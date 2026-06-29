import torch
import clip
from PIL import Image

device = "cuda" if torch.cuda.is_available() else "cpu"

print("Loading CLIP model...")

model, preprocess = clip.load("ViT-B/32", device=device)

print("CLIP model loaded.")

def get_text_embedding(text):
    tokens = clip.tokenize([text]).to(device)

    with torch.no_grad():
        features = model.encode_text(tokens)

    features /= features.norm(dim=-1, keepdim=True)
    return features.cpu().numpy()


def get_image_embedding(image_path):
    image = preprocess(Image.open(image_path)).unsqueeze(0).to(device)

    with torch.no_grad():
        features = model.encode_image(image)

    features /= features.norm(dim=-1, keepdim=True)
    return features.cpu().numpy()