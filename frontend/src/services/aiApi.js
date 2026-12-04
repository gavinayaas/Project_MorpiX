
const BASE_URL = "/api/ai";

export async function checkAIHealth() {
  const response = await fetch(
    `${BASE_URL}/health`,
    {
      signal: AbortSignal.timeout(5000),
    }
  );

  if (!response.ok) {
    throw new Error("AI backend unavailable");
  }

  return response.json();
}

export async function sendAIMessage({
  message,
  mode = "chat",
  history = [],
  signal,
}) {
  const response = await fetch(
    `${BASE_URL}/chat`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        message,
        mode,
        history: history.slice(-12).map(
          ({ role, content }) => ({
            role,
            content,
          })
        ),
      }),

      signal,
    }
  );

  const data = await response
    .json()
    .catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "AI request failed"
    );
  }

  if (!data.success || !data.reply) {
    throw new Error("Invalid AI response");
  }

  return data;
}
