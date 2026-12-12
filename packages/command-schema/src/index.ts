import { z } from "zod";

export type CommandOptionType = "string" | "integer" | "boolean" | "user" | "channel" | "role";

export type CommandOption = {
  name: string;
  description: string;
  type: CommandOptionType;
  required: boolean;
  choices?: { name: string; value: string | number }[];
};

export type EmbedDef = {
  title?: string;
  description?: string;
  color?: number;
  url?: string;
  footer?: string;
  image?: string;
  thumbnail?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
};

export type ButtonDef = {
  customId: string;
  label: string;
  style?: "primary" | "secondary" | "success" | "danger" | "link";
  url?: string;
  disabled?: boolean;
};

export type ModalDef = {
  customId: string;
  title: string;
  fields: Array<{
    customId: string;
    label: string;
    placeholder?: string;
    required?: boolean;
    style?: "short" | "paragraph";
  }>;
};

export type Step =
  | { type: "reply"; content?: string; embeds?: EmbedDef[]; buttons?: ButtonDef[]; ephemeral?: boolean }
  | { type: "showModal"; modal: ModalDef }
  | { type: "addRole" | "removeRole"; roleId: string; target: "self" | string }
  | { type: "sendMessage"; channelId: string; content: string }
  | { type: "setData"; scope: "user" | "guild"; key: string; value: string }
  | { type: "if"; left: string; op: "eq" | "neq" | "contains" | "gt" | "lt"; right: string; then: Step[]; else?: Step[] };

export type CommandDef = {
  id: string;
  name: string;
  description: string;
  options: CommandOption[];
  steps: Step[];
  components?: Array<{ customId: string; steps: Step[] }>;
};

const discordName = z.string().regex(/^[a-z0-9_-]{1,32}$/, "lowercase, 1-32 chars");
const labelName = z.string().min(1).max(45);

const optionSchema: z.ZodType<CommandOption> = z.object({
  name: discordName,
  description: z.string().min(1).max(100),
  type: z.enum(["string", "integer", "boolean", "user", "channel", "role"]),
  required: z.boolean(),
  choices: z.array(z.object({
    name: z.string().min(1).max(100),
    value: z.union([z.string().max(100), z.number()]),
  })).max(25).optional(),
});

const embedSchema: z.ZodType<EmbedDef> = z.object({
  title: z.string().max(256).optional(),
  description: z.string().max(4096).optional(),
  color: z.number().int().min(0).max(0xffffff).optional(),
  url: z.url().optional(),
  footer: z.string().max(2048).optional(),
  image: z.url().optional(),
  thumbnail: z.url().optional(),
  fields: z.array(z.object({
    name: z.string().min(1).max(256),
    value: z.string().min(1).max(1024),
    inline: z.boolean().optional(),
  })).max(25).optional(),
});

const buttonSchema: z.ZodType<ButtonDef> = z.object({
  customId: z.string().min(1).max(55),
  label: z.string().min(1).max(80),
  style: z.enum(["primary", "secondary", "success", "danger", "link"]).optional(),
  url: z.url().optional(),
  disabled: z.boolean().optional(),
});

const modalSchema: z.ZodType<ModalDef> = z.object({
  customId: z.string().min(1).max(80),
  title: z.string().min(1).max(45),
  fields: z.array(z.object({
    customId: z.string().min(1).max(80),
    label: labelName,
    placeholder: z.string().max(100).optional(),
    required: z.boolean().optional(),
    style: z.enum(["short", "paragraph"]).optional(),
  })).min(1).max(5),
});

const replyStepSchema = z.object({
  type: z.literal("reply"),
  content: z.string().max(2000).optional(),
  embeds: z.array(embedSchema).max(10).optional(),
  buttons: z.array(buttonSchema).max(25).optional(),
  ephemeral: z.boolean().optional(),
});

const showModalStepSchema = z.object({
  type: z.literal("showModal"),
  modal: modalSchema,
});

const roleStepSchema = z.object({
  type: z.enum(["addRole", "removeRole"]),
  roleId: z.string().min(1),
  target: z.string().min(1),
});

const sendMessageStepSchema = z.object({
  type: z.literal("sendMessage"),
  channelId: z.string().min(1),
  content: z.string().min(1).max(2000),
});

const setDataStepSchema = z.object({
  type: z.literal("setData"),
  scope: z.enum(["user", "guild"]),
  key: z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/),
  value: z.string().max(2000),
});

const ifStepSchema = z.object({
  type: z.literal("if"),
  left: z.string().max(1000),
  op: z.enum(["eq", "neq", "contains", "gt", "lt"]),
  right: z.string().max(1000),
  then: z.array(z.lazy(() => stepSchema)),
  else: z.array(z.lazy(() => stepSchema)).optional(),
});

export const stepSchema: z.ZodType<Step> = z.lazy(() => z.discriminatedUnion("type", [
  replyStepSchema,
  showModalStepSchema,
  roleStepSchema,
  sendMessageStepSchema,
  setDataStepSchema,
  ifStepSchema,
])) as z.ZodType<Step>;

export const commandDefSchema: z.ZodType<CommandDef> = z.object({
  id: z.string().min(1).max(36),
  name: discordName,
  description: z.string().min(1).max(100),
  options: z.array(optionSchema).max(25),
  steps: z.array(stepSchema).min(1).max(25),
  components: z.array(z.object({
    customId: z.string().min(1).max(55),
    steps: z.array(stepSchema).min(1).max(25),
  })).max(25).optional(),
});

export function parseCommandDef(input: unknown): CommandDef {
  return commandDefSchema.parse(input);
}

const optionTypeIds: Record<CommandOptionType, number> = {
  string: 3,
  integer: 4,
  boolean: 5,
  user: 6,
  channel: 7,
  role: 8,
};

export function commandToDiscordPayload(command: CommandDef) {
  return {
    type: 1,
    name: command.name,
    description: command.description,
    options: command.options.map((option) => ({
      name: option.name,
      description: option.description,
      type: optionTypeIds[option.type],
      required: option.required,
      choices: option.choices,
    })),
  };
}
