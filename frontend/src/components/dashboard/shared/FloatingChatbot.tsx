"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  MessageSquareIcon,
  XIcon,
  SendIcon,
  BotIcon,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { sendChatMessage } from "@/lib/chatbot";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import { useChatbot, type ChatMessage } from "@/context/ChatbotContext";
import { BRAND_ASSISTANT_NAME, BRAND_NAME } from "@/lib/brand";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content: `Hi! I'm ${BRAND_ASSISTANT_NAME}. How can I help you reach your nutrition goals today?`,
};

const CHATBOT_SUGGESTIONS = [
  "What should I eat today?",
  "How to track my macros?",
  "Give me a healthy recipe",
  "Tips for weight loss",
];

const HIDDEN_ROUTE_PREFIXES = [
  "/login",
  "/register",
  "/payment",
  "/admin",
  "/nutritionist",
];

function contextToLocal(msgs: ChatMessage[]): Message[] {
  return [
    WELCOME_MESSAGE,
    ...msgs.map((m, i) => ({
      id: `ctx-${i}`,
      role: m.role,
      content: m.content,
    })),
  ];
}

export function FloatingChatbot() {
  const pathname = usePathname() || "/";
  const {
    isOpen,
    openChatbot,
    closeChatbot,
    messages: ctxMessages,
    addMessage: ctxAddMessage,
    clearMessages,
  } = useChatbot();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(() =>
    contextToLocal(ctxMessages)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const isHiddenRoute = HIDDEN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Sync from context when ctxMessages change
  useEffect(() => {
    if (!isLoading) {
      setMessages(contextToLocal(ctxMessages));
    }
  }, [ctxMessages, isLoading]);

  // Close chat on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !clearConfirmOpen) {
        closeChatbot();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, clearConfirmOpen, closeChatbot]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "auto" });
    }
  }, [messages, isLoading]);

  if (isHiddenRoute) {
    return null;
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 500 || isLoading) return;

    const userMessage: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMessage]);
    ctxAddMessage({ role: "user", content: trimmed });
    setInput("");
    setIsLoading(true);
    setError(null);

    try {
      const botReply = await sendChatMessage(trimmed);
      const assistantMessage: Message = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: botReply,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      ctxAddMessage({ role: "assistant", content: botReply });
    } catch (err: unknown) {
      setError(
        getUserFacingErrorMessage(
          err,
          "Something went wrong. Please try again."
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage(input);
  };

  const handleConfirmClear = () => {
    clearMessages();
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setClearConfirmOpen(false);
  };

  // Keep above mobile bottom tab bar on /client routes
  const isClientDashboard =
    pathname === "/client" || pathname.startsWith("/client/");

  return (
    <div
      data-no-print="true"
      className={
        isOpen
          ? "fixed inset-x-3 bottom-3 z-50 flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6"
          : `fixed right-4 z-50 sm:right-6 ${
              isClientDashboard ? "bottom-20 md:bottom-6" : "bottom-5 sm:bottom-6"
            }`
      }
    >
      {isOpen && (
        <Card
          role="dialog"
          aria-label={BRAND_ASSISTANT_NAME}
          className="flex h-[520px] max-h-[82dvh] w-full sm:w-[380px] flex-col gap-0 overflow-hidden rounded-xl border border-border bg-card py-0 shadow-xl"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border px-4 py-3 text-card-foreground">
            <Avatar className="size-9 border border-border bg-accent">
              <AvatarFallback className="bg-accent text-accent-foreground">
                <BotIcon className="size-5" aria-hidden="true" />
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-foreground">
                {BRAND_ASSISTANT_NAME}
              </h2>
              <p className="text-xs text-muted-foreground">
                {BRAND_NAME} nutrition Q&amp;A
              </p>
            </div>
            {ctxMessages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setClearConfirmOpen(true)}
                aria-label="Clear chat history"
                className="h-9 px-2.5 text-xs text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => closeChatbot()}
              aria-label={`Close ${BRAND_ASSISTANT_NAME}`}
            >
              <XIcon className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="space-y-4 p-4" role="log" aria-live="polite">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <Avatar className="size-7 mt-auto shrink-0 border border-border bg-accent">
                      <AvatarFallback className="bg-accent text-accent-foreground">
                        <BotIcon className="size-4" aria-hidden="true" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`rounded-xl px-3.5 py-2.5 max-w-[84%] text-sm leading-relaxed break-words ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted border border-border text-foreground rounded-bl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div
                  className="flex gap-2.5 justify-start"
                  role="status"
                  aria-label={`${BRAND_ASSISTANT_NAME} is replying`}
                >
                  <Avatar className="size-7 mt-auto shrink-0 border border-border bg-accent">
                    <AvatarFallback className="bg-accent text-accent-foreground">
                      <BotIcon className="size-4" aria-hidden="true" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="rounded-xl rounded-bl-sm px-4 py-3 bg-muted border border-border flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce" />
                    <span
                      className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="size-1.5 rounded-full bg-primary motion-safe:animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-center text-xs text-destructive"
                >
                  {error}
                </div>
              )}
              <div ref={scrollRef} className="h-px w-full" />
            </div>
          </ScrollArea>

          {/* 2x2 Suggestion Grid */}
          {messages.length === 1 && !isLoading && (
            <div className="px-4 pb-3 pt-1">
              <div className="grid grid-cols-2 gap-2">
                {CHATBOT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    className="flex items-center justify-center rounded-xl border border-border bg-background px-3 py-2 text-center text-xs font-medium leading-snug text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="border-t border-border p-3">
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <label htmlFor="svmb-chatbot-input" className="sr-only">
                Ask {BRAND_ASSISTANT_NAME}
              </label>
              <Input
                id="svmb-chatbot-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about nutrition..."
                disabled={isLoading}
                maxLength={500}
                className="flex-1"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
              >
                <SendIcon className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </Card>
      )}

      {!isOpen && (
        <Button
          type="button"
          onClick={() => openChatbot()}
          size="icon-lg"
          aria-label={`Open ${BRAND_ASSISTANT_NAME}`}
          className="size-13 rounded-full shadow-xl"
        >
          <MessageSquareIcon className="size-6" aria-hidden="true" />
        </Button>
      )}

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear chat history?"
        description="This removes all messages in your current assistant session."
        confirmLabel="Clear chat"
        variant="destructive"
        onConfirm={handleConfirmClear}
      />
    </div>
  );
}
