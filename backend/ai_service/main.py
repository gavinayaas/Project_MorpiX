
import os
import time
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field
from typing import Literal

from groq import AsyncGroq, RateLimitError, APIError
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("morphix-ai")

MODEL = "openai/gpt-oss-120b"

API_KEY = os.getenv("GROQ_API_KEY")

if not API_KEY:
    raise RuntimeError(
        "GROQ_API_KEY is not configured"
    )

client = AsyncGroq(
    api_key=API_KEY,
    timeout=60.0,
    max_retries=1,
)

app = FastAPI(
    title="MorphiX AI Engine",
    description="Groq GPT-OSS 120B AI Assistant",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

SYSTEM_PROMPT = """
You are MorphiX AI, an intelligent assistant
integrated into a professional 3D workspace.

Your capabilities include:

1. Three.js and WebGL assistance.
2. Procedural 3D model design.
3. Geometry and topology explanations.
4. Material and lighting recommendations.
5. Model transformation instructions.
6. Educational molecular structures.
7. 3D asset inspection guidance.
8. Natural language modeling assistance.

Provide accurate, concise and useful responses.

Do not claim that you have created, edited,
rendered or inspected an actual model unless
the application confirms that operation.

Never invent geometry statistics.

Never request API keys or confidential credentials.

When asked to create a model, explain the
required geometry and modeling approach.

You are powered by Groq GPT-OSS 120B.
"""


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(
        min_length=1,
        max_length=6000,
    )


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=6000,
    )

    mode: Literal[
        "create",
        "edit",
        "inspect",
        "chat"
    ] = "chat"

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=20,
    )


@app.get("/")
async def root():
    return {
        "service": "MorphiX AI Engine",
        "provider": "Groq",
        "model": MODEL,
        "status": "running",
    }


@app.get("/api/ai/health")
async def health():
    return {
        "status": "ready",
        "provider": "Groq",
        "model": MODEL,
        "api_key_configured": bool(API_KEY),
    }


@app.post("/api/ai/chat")
async def chat(request: ChatRequest):

    started = time.perf_counter()

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        },
        {
            "role": "system",
            "content": (
                f"Current workspace mode: "
                f"{request.mode}"
            ),
        },
    ]

    for item in request.history[-12:]:
        messages.append(
            {
                "role": item.role,
                "content": item.content,
            }
        )

    messages.append(
        {
            "role": "user",
            "content": request.message,
        }
    )

    try:

        completion = await client.chat.completions.create(
            model=MODEL,
            messages=messages,
            temperature=0.3,
            max_completion_tokens=2048,
            reasoning_effort="medium",
            stream=False,
        )

        answer = (
            completion.choices[0]
            .message.content
        )

        if not answer:
            raise HTTPException(
                status_code=502,
                detail="AI returned an empty response",
            )

        elapsed = round(
            time.perf_counter() - started,
            3,
        )

        usage = completion.usage

        return {
            "success": True,
            "reply": answer,
            "provider": "Groq",
            "model": MODEL,
            "mode": request.mode,
            "response_time": elapsed,
            "usage": {
                "prompt_tokens": (
                    usage.prompt_tokens
                    if usage else 0
                ),
                "completion_tokens": (
                    usage.completion_tokens
                    if usage else 0
                ),
                "total_tokens": (
                    usage.total_tokens
                    if usage else 0
                ),
            },
        }

    except RateLimitError:
        raise HTTPException(
            status_code=429,
            detail=(
                "Groq rate limit reached. "
                "Please try again later."
            ),
        )

    except APIError as error:
        logger.error(
            "Groq API error: %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="Groq API request failed",
        )
