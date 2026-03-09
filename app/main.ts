import OpenAI from "openai";
import { read } from "./tools/read";
import { getToolsDefinitions, type Tool } from "./tools/tool";
import z from "zod";
import type { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources";
import { write } from "./tools/write";
import {bash} from "./tools/bash";

const toolsLibrary: Tool<unknown, unknown>[] = [
  read,
  write,
  bash,
];

async function main() {
  const [, , flag, prompt] = process.argv;
  const apiKey = process.env.OPENROUTER_API_KEY ?? 'lmstudio';
  const baseURL = process.env.OPENROUTER_BASE_URL ?? "http://127.0.0.1:1234/v1";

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

  const messages: ChatCompletionMessageParam[] = [
    {
      role: "user",
      content: prompt
    },
  ];

  const tools: ChatCompletionTool[] = getToolsDefinitions(toolsLibrary);

  while (true) {
    const response = await client.chat.completions.create({
      model: "qwen/qwen3-4b-thinking-2507",
      messages,
      tools,
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    const firstChoice = response.choices[0];
    const toolCalls = firstChoice.message.tool_calls || [];

    messages.push(firstChoice.message);

    for (const call of toolCalls) {
      if (call.type === "function") {
        const functionName = call.function.name;
        const tool = toolsLibrary.find(tool => tool.definition.name === functionName);
        if (!tool) {
          continue;
        }
        const args = z.fromJSONSchema(tool.definition.parameters).parse(JSON.parse(call.function.arguments));
        const result = tool.call(args) ?? null;

        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: typeof result === "string" ? result : JSON.stringify(result),
        });
      }
    }

    if (toolCalls.length === 0 || firstChoice.finish_reason === "stop") {
      console.log(response.choices[0].message.content);
      break;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
