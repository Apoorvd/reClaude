import OpenAI from "openai";

const model = "anthropic/claude-haiku-4.5";
const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
    {
        "type": "function",
        "function": {
            "name": "Read",
            "description": "Read and return the contents of a file",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {
                        "type": "string",
                        "description": "The path to the file to read"
                    }
                },
                "required": ["file_path"]
            }
        }
    }
];

async function loop(client: OpenAI, prompt: string) {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: "user", content: prompt }
    ];

    while (true) {
        const response = await client.chat.completions.create({
            model: model,
            messages: messages,
            tools: tools,
        });

        if (!response.choices || response.choices.length === 0) {
            throw new Error("no choices in response");
        }

        if (response.choices.length > 1) {
            throw new Error("too many choices, expected 1");
        }

        console.error(`LOG got choice: ${JSON.stringify(response.choices[0])}`);

        const message = response.choices[0].message;
        const finish_reason = response.choices[0].finish_reason;

        messages.push(message);

        if (finish_reason == "stop") {
            console.error(`LOG finishing loop`);
            console.log(message.content);
            break;
        }

        if (finish_reason == "tool_calls") {
            if (!message.tool_calls || message.tool_calls.length === 0) {
                throw new Error("no tool calls in response");
            }

            for (const tool_call of message.tool_calls) {
                if (tool_call.type != "function") {
                    throw new Error(`unexpected tool call type: ${tool_call.type}`);
                }

                if (tool_call.function.name != "Read") {
                    throw new Error(`unknown tool call function: ${tool_call.function.name}`);
                }

                const args = JSON.parse(tool_call.function.arguments);
                const file_path = args.file_path;
                console.error(`Calling function Read on file_path = ${file_path}`);

                const file = Bun.file(file_path);
                const file_contents = await file.text();
                console.error(`Function result = ${file_contents}`);

                messages.push({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": file_contents,
                });
            }
            continue;
        }

        throw new Error(`finish reason ${finish_reason} is unknown`);
    }

    return messages;
}

async function main() {
    const [, , flag, prompt] = process.argv;
    const apiKey = process.env.OPENROUTER_API_KEY;
    const baseURL =
        process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

    if (!apiKey) {
        throw new Error("OPENROUTER_API_KEY is not set");
    }
    if (flag !== "-p" || !prompt) {
        throw new Error("error: -p flag is required");
    }

    const client = new OpenAI({
        apiKey: apiKey,
        baseURL: baseURL,
    });

    await loop(client, prompt);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
