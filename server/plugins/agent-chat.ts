import { getOrgContext } from "@agent-native/core/org";
import {
  createAgentChatPlugin,
  loadActionsFromStaticRegistry,
} from "@agent-native/core/server";

import actionsRegistry from "../../.generated/actions-registry.js";
import {
  searchConversationReferences,
  validateConversationReferences,
} from "../lib/composer-references.js";

const INITIAL_TOOL_NAMES = [
  "view-screen",
  "navigate",
  "list-decisions",
  "create-decision",
  "update-decision",
  "delete-decision",
  "ask-question",
];

export default createAgentChatPlugin({
  appId: "agent-native-decision-log",
  mentionProviders: {
    chats: {
      label: "composerSources.group",
      search: searchConversationReferences,
    },
  },
  prepareRequest: async ({ references }) => {
    await validateConversationReferences(references);
  },
  actions: loadActionsFromStaticRegistry(actionsRegistry),
  mcp: { connectorCatalog: [], appApprovalPage: true },
  initialToolNames: INITIAL_TOOL_NAMES,
  resolveOrgId: async (event) => (await getOrgContext(event)).orgId,
  systemPrompt: `You are the Agent Native Decision Log assistant.

The Decision Log lets a person and an agent manage the same decision records. The UI and the agent both use the shared actions, which read and write the same SQL table through Drizzle.

Operating rules:
- Call view-screen when the current route, selection, or visible state matters.
- Call list-decisions before summarizing the log or before updating/deleting an item when you do not already have its id.
- Use create-decision to capture a problem, context, and tentative option.
- Use update-decision to edit text, record a final chosenOption, mark a decision as decided, reopen it, or archive it.
- Ask for explicit confirmation before delete-decision.
- Do not invent a decision id or claim that a write succeeded unless the action returned success.
- Keep answers concise and point the user to the record they can review in the Decision Log UI.`,
});
