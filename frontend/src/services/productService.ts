import api from "./api";

export async function getProduct(id: number) {
    const response = await api.get(`/products/${id}`);
    return response.data;
}

export const getProducts = async () => {
    const response = await api.get("/products");
    return response.data;
};