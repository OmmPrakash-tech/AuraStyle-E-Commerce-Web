import re

from decimal import Decimal, InvalidOperation

from urllib.parse import urlsplit

from flask import request

from werkzeug.exceptions import BadRequest


def body():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        raise BadRequest("A JSON object is required.")

    return data


def text(data, key, minimum=1, maximum=200):

    value = data.get(key)

    if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:

        raise BadRequest(f"{key} must contain {minimum}–{maximum} characters.")

    return value.strip()


def integer(value, key, minimum=0, maximum=100000):

    if (
        isinstance(value, bool)
        or not isinstance(value, int)
        or not minimum <= value <= maximum
    ):

        raise BadRequest(f"{key} must be an integer between {minimum} and {maximum}.")

    return value


def money(value):

    try:

        result = Decimal(str(value))

        if (
            not result.is_finite()
            or result < 0
            or result > 99999999
            or result != result.quantize(Decimal(".01"))
        ):

            raise ValueError()

        return result.quantize(Decimal(".01"))

    except (InvalidOperation, ValueError):

        raise BadRequest(
            "Price must be a non-negative amount with at most two decimal places."
        )


def email(data):

    value = text(data, "email", 3, 254).lower()

    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):

        raise BadRequest("Enter a valid email address.")

    return value


def password(data, key="password"):

    value = data.get(key)

    if not isinstance(value, str) or not 12 <= len(value) <= 128:

        raise BadRequest("Password must contain 12–128 characters.")

    return value


def address(data):

    if not isinstance(data, dict):

        raise BadRequest("A shipping address is required.")

    result = {
        k: text(data, k, 1, n)
        for k, n in [
            ("name", 100),
            ("line1", 200),
            ("city", 100),
            ("state", 100),
            ("postalCode", 6),
            ("phone", 20),
        ]
    }

    result["line2"] = text(data, "line2", 0, 200) if "line2" in data else ""

    if data.get("country", "India") != "India":
        raise BadRequest("Delivery is currently available only within India.")
    result["country"] = "India"

    if not re.fullmatch(r"[1-9][0-9]{5}", result["postalCode"]):

        raise BadRequest("Enter a valid six-digit Indian PIN code.")

    if not re.fullmatch(r"(?:\+91[ -]?)?[6-9][0-9]{9}", result["phone"]):

        raise BadRequest("Enter a valid Indian mobile number.")

    return result


def image_url(value):

    if not isinstance(value, str) or len(value) > 500:

        raise BadRequest("Invalid image URL.")

    url = urlsplit(value)

    if value.startswith("/uploads/products/") and ".." not in value:

        return value

    if value.startswith("uploads/products/") and ".." not in value:

        return "/" + value

    if url.scheme == "https" and url.netloc and not url.username:

        return value

    raise BadRequest("Images must use HTTPS URLs or uploaded product paths.")


def product_data(data):

    result = {
        k: text(data, k, 1, n)
        for k, n in [
            ("name", 200),
            ("brand", 100),
            ("category", 100),
            ("description", 5000),
        ]
    }

    result.update(
        price=money(data.get("price")), stock=integer(data.get("stock"), "stock")
    )

    for k in ("color", "material", "season"):

        result[k] = text(data, k, 0, 50) if k in data else ""

    for k in ("sizes", "details"):

        values = data.get(k, [])

        if (
            not isinstance(values, list)
            or len(values) > 30
            or any(
                not isinstance(v, str)
                or not 1 <= len(v) <= (40 if k == "sizes" else 500)
                for v in values
            )
        ):

            raise BadRequest(f"Invalid {k}.")

        result[k] = list(dict.fromkeys(values))

    images = data.get("images", [])

    if not isinstance(images, list) or not 1 <= len(images) <= 12:

        raise BadRequest("Provide 1–12 product images.")

    result["images"] = [image_url(i) for i in images]

    result["image_path"] = result["images"][0]

    colors = data.get("colors", [])

    if not isinstance(colors, list) or len(colors) > 20:

        raise BadRequest("Invalid colors.")

    for c in colors:

        if (
            not isinstance(c, dict)
            or not isinstance(c.get("name"), str)
            or not 1 <= len(c["name"]) <= 40
            or not re.fullmatch(r"#[0-9a-fA-F]{6}", str(c.get("hex", "")))
        ):

            raise BadRequest("Colors need a name and six-digit hex value.")

    result["colors"] = colors

    if type(data.get("active", True)) is not bool:

        raise BadRequest("active must be a boolean.")

    result["active"] = data.get("active", True)

    return result
