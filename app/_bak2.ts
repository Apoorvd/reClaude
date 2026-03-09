import OpenAI from "openai";

// type ReadFileArgs = { file_path: string };
type MessageType = { role: string, content: string, tool_call_id: string | undefined }

const handlers = {
  Read: async (file_path: string) => {
    // return await Bun.file(file_path).text()
    const fs = await import("node:fs/promises");
    return fs.readFile(file_path, "utf8")
    // return await import("node:fs/promises").then(m => m.readFile(file_path, "utf8"))
  }
}

async function maint2() {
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

  let user_session: MessageType[] = [];
  user_session.push({role: "user", content: prompt})

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL,
  });

  let isCompleted = false;

  while (!isCompleted) {
    const response = await client.chat.completions.create({
      model: "anthropic/claude-haiku-4.5",
      messages: user_session,
      tools: [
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
      ]
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }


    if (response.choices && response.choices.length > 0) {
      for (let choice of response.choices) {
        user_session.push(choice.message);

        // choice.finish_reason === "stop" or "tool_calls"
        if (choice.finish_reason === "stop") {
          // stop
          isCompleted = true;
          console.log(choice.message.content)

        } else if (choice.message.tool_calls) {
          for (const tool of choice.message.tool_calls) {
            if (tool.type === "function") {
              let file_obj = JSON.parse(tool.function.arguments);

              if (!(tool.function.name in handlers)) {
                throw new Error(`Unknown tool: ${tool.function.name}`)
              }

              try {
                const content = await handlers[tool.function.name](file_obj.file_path)

                user_session.push({
                  role: "tool",
                  tool_call_id: tool.id,
                  content: content
                });
              } catch (e) {
                console.error(e)
              }
            }
          }
        } else {
          console.log(response.choices[0].message.content);
        }
      }
    }
  }
}

maint2();