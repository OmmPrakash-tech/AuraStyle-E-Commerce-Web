from flask import Flask
from flask_cors import CORS
from flask import send_from_directory
import os
from services.clip_service import get_text_embedding
from services.vector_service import VectorDatabase
from models import Product

from config import Config
from database import db
from routes import api


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "..", "uploads", "products")

app = Flask(__name__)

app.config.from_object(Config)

db.init_app(app)

CORS(app)

app.register_blueprint(api)

with app.app_context():
    db.create_all()

if __name__ == "__main__":
    app.run(debug=True)

@app.route("/uploads/products/<filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

