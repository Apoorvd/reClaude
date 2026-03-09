import OpenAI from "openai";
import fs from "fs/promises";

async function maint() {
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

  const response = await client.chat.completions.create({
    model: "anthropic/claude-haiku-4.5",
    messages: [{ role: "user", content: prompt }],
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
  //console.log(response.choices);
  //console.log("starting tool call")
  if (response.choices.length > 0) {
    const message = response.choices[0].message;

    if (message.tool_calls && message.tool_calls.length > 0) {
      //console.log("Message tool call length", message.tool_calls.length);
      const toolCall = message.tool_calls[0];

      if ("function" in toolCall) {
        const functionName = toolCall.function.name;
        //console.log(`functionName: ${functionName}`);

        const args = JSON.parse(toolCall.function.arguments);

        if (functionName && functionName === "Read") {
          const filePath = args.file_path;
          //console.log(`filePath: ${filePath}`);

          const fileContent = await fs.readFile(filePath, "utf8");

          console.log(fileContent);
          return;
        }
      }

    } //8068025029 // kota
  }
  // You can use print statements as follows for debugging, they'll be visible when running tests.
  console.error("Logs from your program will appear here!");

  // TODO: Uncomment the lines below to pass the first stage
  console.log(response.choices[0].message.content);
}

maint().catch((err) => {
  console.error(err);
  process.exit(1);
});
