import clip
import torch
from PIL import Image

# Device (GPU if available, otherwise CPU)
device = "cuda" if torch.cuda.is_available() else "cpu"

print(f"Loading CLIP model on {device}...")

model, preprocess = clip.load("ViT-B/32", device=device)

print("CLIP model loaded successfully.")


def get_image_embedding(image_path):
    """
    Generate a CLIP embedding from an image.
    Returns a normalized numpy vector.
    """

    image = preprocess(Image.open(image_path)).unsqueeze(0).to(device)

    with torch.no_grad():
        embedding = model.encode_image(image)

    embedding = embedding / embedding.norm(dim=-1, keepdim=True)

    return embedding.cpu().numpy().astype("float32")


def get_text_embedding(text):
    """
    Generate a CLIP embedding from text.
    Returns a normalized numpy vector.
    """

    text_tokens = clip.tokenize([text]).to(device)

    with torch.no_grad():
        embedding = model.encode_text(text_tokens)

    embedding = embedding / embedding.norm(dim=-1, keepdim=True)

    return embedding.cpu().numpy().astype("float32")
