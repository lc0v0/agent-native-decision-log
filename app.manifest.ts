export default {
  ...{
    id: "agent-native-decision-log",
    displayName: "Agent Native Decision Log",
    aliases: [],
    routing: {
      domainSummary:
        "A shared decision log where humans and agents create, update, review, archive, and discuss decisions.",
      canonicalIntents: [
        "open the decision log",
        "capture a decision",
        "review open decisions",
        "start a chat",
      ],
      entityNouns: ["decision", "chat thread"],
      negativeDisambiguators: [],
    },
    screens: {
      defaultLandingScreen: "home",
      definitions: {
        home: {
          show: {
            route: "/home",
          },
        },
        chat: {
          show: {
            route: "/chat",
          },
        },
        thread: {
          show: {
            route: "/chat/:threadId",
            params: {
              type: "object",
              properties: {
                threadId: {
                  type: "string",
                  minLength: 1,
                },
              },
              required: ["threadId"],
            },
          },
        },
        database: {
          show: {
            route: "/database",
          },
        },
        extensions: {
          show: {
            route: "/extensions",
          },
        },
        observability: {
          show: {
            route: "/observability",
          },
        },
        agent: {
          show: {
            route: "/settings/agent",
          },
        },
        settings: {
          show: {
            route: "/settings",
          },
        },
      },
    },
    entities: {
      thread: {
        show: "thread",
      },
    },
    suggestableCapabilities: [],
    guide:
      "Use list-decisions before editing or summarizing the log. Treat decisions as shared records owned by the current user.",
  },
  viewPolicy: {
    background: "keep",
    query: "reveal",
    create: "reveal",
    navigate: "open",
  } as const,
};
