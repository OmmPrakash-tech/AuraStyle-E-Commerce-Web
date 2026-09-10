from uuid import uuid4
from hashlib import sha256
import json
from decimal import Decimal
from flask import Blueprint, jsonify, request, g, current_app
from sqlalchemy import or_, func, update
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import BadRequest, NotFound, Conflict, Unauthorized, Forbidden
from database import db
from models import (
    Product,
    User,
    AuthSession,
    Address,
    Order,
    OrderItem,
    Review,
    EmailToken,
    now,
)
from services.mail_service import configured, require_mail, queue_link, queue_message
from security import require_user, current_user, sign_in, COOKIE, limiter
from validation import (
    body,
    text,
    email,
    password,
    integer,
    address,
    product_data,
    money,
)

api = Blueprint("api", __name__)
DUMMY_HASH = generate_password_hash("unused-timing-equalizer")


def found(model, identifier):
    item = db.session.get(model, identifier)
    if item is None:
        raise NotFound("Record not found.")
    return item


def page(query, per_page=24):
    try:
        number = int(request.args.get("page", 1))
        size = int(request.args.get("limit", per_page))
        if number < 1 or not 1 <= size <= 100:
            raise ValueError()
    except ValueError:
        raise BadRequest("Invalid pagination parameters.")
    return query.paginate(page=number, per_page=size, error_out=False)


@api.get("/health")
def health():
    db.session.execute(db.text("SELECT 1"))
    return jsonify(status="ok")


@api.get("/auth/session")
def session_info():
    user, auth = current_user()
    return jsonify(
        user=user.to_dict() if user else None, csrfToken=auth.csrf if auth else None
    )


@api.post("/auth/register")
@limiter.limit("5 per minute")
def register():
    data = body()
    user = User(
        name=text(data, "name", 2, 100),
        email=email(data),
        password_hash=generate_password_hash(password(data)),
    )
    db.session.add(user)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        raise Conflict("Unable to register with this email. Try signing in.")
    if configured():
        queue_link(user, "verify")
    return sign_in(user), 201


@api.post("/auth/login")
@limiter.limit("10 per minute")
def login():
    data = body()
    user = User.query.filter_by(email=email(data)).first()
    value = data.get("password", "")
    if not isinstance(value, str) or len(value) > 128:
        raise BadRequest("Invalid password.")
    valid = check_password_hash(user.password_hash if user else DUMMY_HASH, value)
    if not user or not valid or not user.active:
        raise Unauthorized("Invalid email or password.")
    return sign_in(user)


def email_rate_key():
    data = request.get_json(silent=True)
    value = data.get("email", "") if isinstance(data, dict) else ""
    return sha256(str(value).strip().lower().encode()).hexdigest()


@api.post("/auth/forgot-password")
@limiter.limit("5 per minute")
@limiter.limit("3 per hour", key_func=email_rate_key)
def forgot_password():
    value = email(body())
    require_mail()
    user = User.query.filter_by(email=value, active=True).first()
    if user:
        queue_link(user, "reset")
    db.session.commit()
    return (
        jsonify(
            message="If an active account matches this email, a reset link has been queued. Check your inbox and spam folder. Links expire after 30 minutes."
        ),
        202,
    )


@api.post("/auth/resend-verification")
@limiter.limit("3 per hour")
@require_user()
def resend_verification():
    if g.user.email_verified:
        return jsonify(message="Your email is already verified.")
    require_mail()
    queue_link(g.user, "verify")
    db.session.commit()
    return (
        jsonify(
            message="A verification link has been queued. Check your inbox and spam folder. Links expire after 24 hours."
        ),
        202,
    )


def consume_email_token(data, purpose):
    token = text(data, "token", 43, 43)
    hashed = sha256(token.encode()).hexdigest()
    record = EmailToken.query.filter_by(token_hash=hashed, purpose=purpose).first()
    if not record or record.expires_at <= now():
        raise BadRequest("This link is invalid or has expired. Request a new link.")
    # Lock the account first: password updates and sibling-token invalidation
    # serialize even when two distinct valid links arrive concurrently.
    user = User.query.filter_by(id=record.user_id).with_for_update().first()
    if not user or not user.active:
        raise BadRequest("This link is invalid or has expired. Request a new link.")
    deleted = (
        EmailToken.query.filter_by(token_hash=hashed, purpose=purpose)
        .filter(EmailToken.expires_at > now())
        .delete(synchronize_session=False)
    )
    if deleted != 1:
        raise BadRequest("This link has already been used. Request a new link.")
    EmailToken.query.filter_by(user_id=user.id, purpose=purpose).delete(
        synchronize_session=False
    )
    return user


@api.post("/auth/verify-email")
@limiter.limit("10 per minute")
def verify_email():
    user = consume_email_token(body(), "verify")
    user.email_verified = True
    db.session.commit()
    return jsonify(message="Email verified. You can now place orders.")


@api.post("/auth/reset-password")
@limiter.limit("10 per minute")
def reset_password():
    data = body()
    new_hash = generate_password_hash(password(data, "newPassword"))
    user = consume_email_token(data, "reset")
    user.password_hash = new_hash
    user.email_verified = True
    EmailToken.query.filter_by(user_id=user.id).delete(synchronize_session=False)
    AuthSession.query.filter_by(user_id=user.id).delete()
    if configured():
        queue_message(
            user.email,
            "AuraStyle password reset",
            "Your password was reset and all sessions were signed out. If this was not you, contact the store administrator immediately.",
        )
    db.session.commit()
    response = jsonify(
        message="Password reset successfully. Sign in with your new password."
    )
    response.delete_cookie(COOKIE, path="/")
    return response


@api.post("/auth/logout")
@require_user()
def logout():
    db.session.delete(g.auth)
    db.session.commit()
    response = jsonify(message="Signed out.")
    response.delete_cookie(COOKIE, path="/")
    return response


@api.patch("/account")
@require_user()
def account():
    data = body()
    g.user.name = text(data, "name", 2, 100)
    db.session.commit()
    return jsonify(user=g.user.to_dict())


@api.post("/account/password")
@require_user()
def change_password():
    data = body()
    old = text(data, "currentPassword", 1, 128)
    if not check_password_hash(g.user.password_hash, old):
        raise BadRequest("Current password is incorrect.")
    g.user.password_hash = generate_password_hash(password(data, "newPassword"))
    AuthSession.query.filter_by(user_id=g.user.id).delete()
    EmailToken.query.filter_by(user_id=g.user.id, purpose="reset").delete()
    if configured():
        queue_message(
            g.user.email,
            "AuraStyle password changed",
            "Your password was changed. All other sessions have been signed out. If this was not you, reset your password immediately.",
        )
    return sign_in(g.user)


@api.route("/addresses", methods=["GET", "POST"])
@require_user()
def addresses():
    if request.method == "POST":
        if Address.query.filter_by(user_id=g.user.id).count() >= 20:
            raise BadRequest("You can save up to 20 addresses.")
        item = Address(user_id=g.user.id, data=address(body()))
        db.session.add(item)
        db.session.commit()
        return jsonify(item.to_dict()), 201
    return jsonify(
        [
            a.to_dict()
            for a in Address.query.filter_by(user_id=g.user.id).order_by(Address.id)
        ]
    )


@api.route("/addresses/<int:id>", methods=["PUT", "DELETE"])
@require_user()
def edit_address(id):
    item = Address.query.filter_by(id=id, user_id=g.user.id).first_or_404()
    if request.method == "DELETE":
        db.session.delete(item)
    else:
        item.data = address(body())
    db.session.commit()
    return jsonify(
        message="Address saved." if request.method == "PUT" else "Address removed."
    )


@api.get("/products")
def products():
    query = Product.query.filter_by(active=True)
    search = request.args.get("q", "").strip()[:200]
    if search:
        term = (
            "%"
            + search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            + "%"
        )
        query = query.filter(
            or_(
                *[
                    column.ilike(term, escape="\\")
                    for column in (
                        Product.name,
                        Product.brand,
                        Product.category,
                        Product.description,
                        Product.color,
                        Product.material,
                    )
                ]
            )
        )
    if request.args.get("category"):
        query = query.filter_by(category=request.args["category"])
    for field, comparison in [
        ("minPrice", Product.price.__ge__),
        ("maxPrice", Product.price.__le__),
    ]:
        if request.args.get(field):
            query = query.filter(comparison(money(request.args[field])))
    if request.args.get("inStock") == "true":
        query = query.filter(Product.stock > 0)
    sorts = {
        "newest": Product.id.desc(),
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "rating": Product.rating.desc(),
        "name": Product.name.asc(),
    }
    result = page(
        query.order_by(
            sorts.get(request.args.get("sort"), Product.id.desc()), Product.id
        )
    )
    return jsonify(
        items=[p.to_dict() for p in result.items],
        total=result.total,
        page=result.page,
        pages=result.pages,
    )


@api.get("/categories")
def categories():
    return jsonify(
        [
            v[0]
            for v in db.session.query(Product.category)
            .filter(Product.active.is_(True), Product.category.isnot(None))
            .distinct()
            .order_by(Product.category)
        ]
    )


@api.get("/products/<int:id>")
def product(id):
    item = found(Product, id)
    if not item.active:
        raise NotFound("Product is no longer available.")
    return jsonify(item.to_dict())


@api.post("/products")
@require_user(admin=True)
def create_product():
    item = Product(**product_data(body()))
    db.session.add(item)
    db.session.commit()
    return jsonify(product=item.to_dict()), 201


@api.put("/products/<int:id>")
@require_user(admin=True)
def edit_product(id):
    data = body()
    values = product_data(data)
    version = integer(data.get("version"), "version", 1)
    result = db.session.execute(
        update(Product)
        .where(Product.id == id, Product.version == version)
        .values(**values, version=Product.version + 1)
    )
    if not result.rowcount:
        raise Conflict("This product changed. Reload it before saving.")
    db.session.commit()
    return jsonify(product=found(Product, id).to_dict())


@api.delete("/products/<int:id>")
@require_user(admin=True)
def delete_product(id):
    item = found(Product, id)
    item.active = False
    item.version += 1
    db.session.commit()
    return jsonify(message="Product archived. Existing order records are preserved.")


@api.post("/uploads")
@require_user(admin=True)
@limiter.limit("20 per minute")
def upload():
    from PIL import Image, UnidentifiedImageError
    from pathlib import Path

    file = request.files.get("image")
    if not file:
        raise BadRequest("Choose an image.")
    try:
        image = Image.open(file.stream)
        if image.width * image.height > 20000000:
            raise BadRequest("Image is too large.")
        image.load()
        image.thumbnail((1600, 1600))
        filename = str(uuid4()) + ".jpg"
        image.convert("RGB").save(
            Path(current_app.config["UPLOAD_FOLDER"]) / filename, "JPEG", quality=85
        )
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise BadRequest("Upload a valid PNG, JPEG or WebP image.")
    return jsonify(url="/uploads/products/" + filename), 201


def quote(data):
    lines = data.get("items")
    if not isinstance(lines, list) or not 1 <= len(lines) <= 50:
        raise BadRequest("Cart must contain 1–50 items.")
    result, quantities, keys = [], {}, set()
    for line in lines:
        if not isinstance(line, dict):
            raise BadRequest("Invalid cart item.")
        id = integer(line.get("productId"), "productId", 1)
        count = integer(line.get("quantity"), "quantity", 1, 99)
        p = found(Product, id)
        if not p.active:
            raise Conflict(f"{p.name} is no longer available.")
        size, color = line.get("size") or "", line.get("color") or ""
        if not isinstance(size, str) or not isinstance(color, str):
            raise BadRequest("Invalid product selection.")
        if (size and size not in (p.sizes or [])) or (p.sizes and not size):
            raise BadRequest(f"Select a valid size for {p.name}.")
        if (color and color not in [c["hex"] for c in (p.colors or [])]) or (
            p.colors and not color
        ):
            raise BadRequest(f"Select a valid color for {p.name}.")
        key = (id, size, color)
        if key in keys:
            raise BadRequest("Duplicate cart line.")
        keys.add(key)
        quantities[id] = quantities.get(id, 0) + count
        if quantities[id] > p.stock:
            raise Conflict(
                f"Only {p.stock} units of {p.name} are available. Update your bag."
            )
        result.append(
            dict(
                productId=id,
                version=p.version,
                name=p.name,
                image=(p.images or [p.image_path or ""])[0],
                size=size,
                color=color,
                quantity=count,
                price=float(p.price),
                subtotal=float(p.price * count),
            )
        )
    subtotal = sum(
        (Decimal(str(i["price"])) * i["quantity"] for i in result), Decimal(0)
    )
    shipping = Decimal(0) if subtotal >= 3000 else Decimal(99)
    return (
        dict(
            items=result,
            subtotal=float(subtotal),
            shipping=float(shipping),
            total=float(subtotal + shipping),
            currency="INR",
        ),
        quantities,
    )


@api.post("/checkout/quote")
@require_user()
def checkout_quote():
    result, _ = quote(body())
    return jsonify(result)


@api.route("/orders", methods=["GET", "POST"])
@require_user()
def orders():
    if request.method == "GET":
        result = page(
            Order.query.filter_by(user_id=g.user.id).order_by(Order.created_at.desc())
        )
        return jsonify(
            items=[o.to_dict() for o in result.items],
            pages=result.pages,
            total=result.total,
        )
    if not g.user.email_verified:
        raise Forbidden(
            "Verify your email from your account page before placing an order."
        )
    data = body()
    key = request.headers.get("Idempotency-Key", "")
    if not 16 <= len(key) <= 80:
        raise BadRequest("A checkout request key is required.")
    fingerprint = sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    prior = Order.query.filter_by(user_id=g.user.id, idempotency_key=key).first()
    if prior:
        if prior.request_hash != fingerprint:
            raise Conflict("Checkout key was already used for another order.")
        return jsonify(prior.to_dict())
    destination = address(data.get("address"))
    if data.get("paymentMethod") != "cash_on_delivery":
        raise BadRequest("Cash on delivery is the available payment method.")
    pricing, quantities = quote(data)
    if money(data.get("expectedTotal")) != money(pricing["total"]):
        raise Conflict(
            "Prices changed. Refresh the checkout total before placing your order."
        )
    order = Order(
        id=str(uuid4()),
        user_id=g.user.id,
        idempotency_key=key,
        request_hash=fingerprint,
        address=destination,
        subtotal=pricing["subtotal"],
        shipping=pricing["shipping"],
        total=pricing["total"],
    )
    db.session.add(order)
    try:
        db.session.flush()
        for id, qty in sorted(quantities.items()):
            result = db.session.execute(
                update(Product)
                .where(
                    Product.id == id,
                    Product.active.is_(True),
                    Product.stock >= qty,
                    Product.version
                    == next(
                        item["version"]
                        for item in pricing["items"]
                        if item["productId"] == id
                    ),
                )
                .values(stock=Product.stock - qty, version=Product.version + 1)
            )
            if result.rowcount != 1:
                raise Conflict("Inventory changed. Review your bag and try again.")
        for i in pricing["items"]:
            order.items.append(
                OrderItem(
                    product_id=i["productId"],
                    name=i["name"],
                    image=i["image"],
                    size=i["size"],
                    color=i["color"],
                    quantity=i["quantity"],
                    price=i["price"],
                )
            )
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        prior = Order.query.filter_by(user_id=g.user.id, idempotency_key=key).first()
        if prior and prior.request_hash == fingerprint:
            return jsonify(prior.to_dict())
        raise Conflict("Order could not be created. Please retry.")
    return jsonify(order.to_dict()), 201


@api.get("/orders/<id>")
@require_user()
def order_details(id):
    order = found(Order, id)
    if order.user_id != g.user.id and g.user.role != "admin":
        raise NotFound("Order not found.")
    return jsonify(order.to_dict())


@api.get("/admin/dashboard")
@require_user(admin=True)
def dashboard():
    revenue = (
        db.session.query(func.coalesce(func.sum(Order.total), 0))
        .filter_by(status="delivered")
        .scalar()
    )
    return jsonify(
        revenue=float(revenue),
        users=User.query.count(),
        orders=Order.query.count(),
        products=Product.query.filter_by(active=True).count(),
        lowStock=Product.query.filter(
            Product.active.is_(True), Product.stock < 5
        ).count(),
    )


@api.get("/admin/products")
@require_user(admin=True)
def admin_products():
    result = page(Product.query.order_by(Product.id.desc()), 50)
    return jsonify(items=[p.to_dict() for p in result.items], pages=result.pages)


@api.get("/admin/orders")
@require_user(admin=True)
def admin_orders():
    result = page(Order.query.order_by(Order.created_at.desc()), 50)
    return jsonify(items=[o.to_dict() for o in result.items], pages=result.pages)


@api.patch("/admin/orders/<id>")
@require_user(admin=True)
def order_status(id):
    data = body()
    order = Order.query.filter_by(id=id).with_for_update().first_or_404()
    transitions = {
        "placed": ["processing", "cancelled"],
        "processing": ["shipped", "cancelled"],
        "shipped": ["delivered"],
        "delivered": [],
        "cancelled": [],
    }
    target = data.get("status")
    if target not in transitions.get(order.status, []):
        raise Conflict("This order status transition is not allowed.")
    previous = order.status
    changed = db.session.execute(
        update(Order)
        .where(Order.id == id, Order.status == previous)
        .values(
            status=target, payment_status="paid" if target == "delivered" else "unpaid"
        )
    )
    if changed.rowcount != 1:
        raise Conflict("Order changed. Reload and try again.")
    if target == "cancelled":
        for item in sorted(order.items, key=lambda i: i.product_id):
            db.session.execute(
                update(Product)
                .where(Product.id == item.product_id)
                .values(
                    stock=Product.stock + item.quantity, version=Product.version + 1
                )
            )
    db.session.commit()
    return jsonify(found(Order, id).to_dict())


@api.get("/admin/users")
@require_user(admin=True)
def admin_users():
    result = page(User.query.order_by(User.id.desc()), 50)
    return jsonify(items=[u.to_dict() for u in result.items], pages=result.pages)


@api.patch("/admin/users/<int:id>")
@require_user(admin=True)
def user_status(id):
    item = found(User, id)
    data = body()
    if item.role == "admin":
        raise BadRequest(
            "Administrator accounts must be managed through the server CLI."
        )
    if type(data.get("active")) is not bool:
        raise BadRequest("active must be a boolean.")
    item.active = data["active"]
    if not item.active:
        AuthSession.query.filter_by(user_id=id).delete()
    db.session.commit()
    return jsonify(item.to_dict())


@api.route("/products/<int:id>/reviews", methods=["GET", "POST"])
def reviews(id):
    found(Product, id)
    if request.method == "POST":
        return save_review(id)
    result = page(
        Review.query.filter_by(product_id=id).order_by(Review.created_at.desc())
    )
    names = {
        u.id: u.name
        for u in User.query.filter(User.id.in_([r.user_id for r in result.items])).all()
    }
    return jsonify(
        items=[
            dict(
                id=r.id,
                name=names[r.user_id],
                rating=r.rating,
                text=r.text,
                createdAt=r.created_at.isoformat() + "Z",
            )
            for r in result.items
        ],
        pages=result.pages,
    )


@require_user()
def save_review(id):
    delivered = (
        db.session.query(OrderItem.id)
        .join(Order)
        .filter(
            Order.user_id == g.user.id,
            Order.status == "delivered",
            OrderItem.product_id == id,
        )
        .first()
    )
    if not delivered:
        raise BadRequest("Reviews are available after delivery of your purchase.")
    data = body()
    if Review.query.filter_by(user_id=g.user.id, product_id=id).first():
        raise Conflict("You have already reviewed this product.")
    db.session.add(
        Review(
            product_id=id,
            user_id=g.user.id,
            rating=integer(data.get("rating"), "rating", 1, 5),
            text=text(data, "text", 5, 1500),
        )
    )
    db.session.flush()
    average, count = (
        db.session.query(func.avg(Review.rating), func.count(Review.id))
        .filter_by(product_id=id)
        .one()
    )
    p = found(Product, id)
    p.rating, p.review_count = round(float(average), 1), count
    db.session.commit()
    return jsonify(message="Thank you for your review."), 201


@api.post("/stylist")
@limiter.limit("6 per minute")
def stylist():
    from services.stylist_service import recommend

    return jsonify(recommend(text(body(), "query", 2, 1000)))


@api.post("/search/text")
def search_text():
    query = text(body(), "query", 1, 200)
    from services.stylist_service import candidates

    return jsonify([p.to_dict() for p in candidates(query)])
