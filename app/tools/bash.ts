import z from "zod";
import { execSync } from "child_process";
import { createTool } from "./tool";

const BashToolParamsSchema = z.strictObject({
    command: z
        .string()
        .min(1)
        .describe("Execute a shell script that helps us with basic commands.")
});

type BashToolParams = z.infer<typeof BashToolParamsSchema>;

export const bash = createTool<BashToolParams>({
    name: "Bash",
    description: "Execute a shell script",
    parameters: z.toJSONSchema(BashToolParamsSchema),
    call: ({ command }) => {
        return execSync(command, { encoding: "utf8" });
    },
});

/* This is what final zod schema translation looks like
{
  type: "function",
  function: {
    name: "Bash",
    description: "Execute a shell command",
    parameters: {
      "type": "object",
      "properties": {
        "command": {
          "type": "string",
          "minLength": 1,
          "description": "Shell command to execute"
        }
      },
      "required": ["command"],
      "additionalProperties": false
    }
  }
}

 */