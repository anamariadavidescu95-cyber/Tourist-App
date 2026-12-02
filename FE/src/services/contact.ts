const API_URL = "http://localhost:8080";

export interface ContactRequest {
  name: string;
  email: string;
  message: string;
}

export async function sendContactMessage(data: ContactRequest): Promise<void> {
  const response = await fetch(`${API_URL}/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Failed to send message (${response.status})`);
  }
}
