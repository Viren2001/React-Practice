import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send, Bot, Plus, Loader2 } from "lucide-react";
import { chatWithAI, parseExpense, isDemoMode } from "../utils/geminiService";
import { useToast } from "../contexts/ToastContext";

const AIAssistant = ({ expenses = [], addExpense, categories = [], currency = "₹" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      content: isDemoMode
        ? "Running in offline demo mode. You can still type quick entries like 'Spent 250 on coffee' to add an expense. Full ledger Q&A is not enabled yet."
        : "Ask anything about your recent spending, or type an entry like 'Spent 420 on groceries' to add it to your ledger.",
      timestamp: new Date(),
    },
  ]);
  const [activeInput, setActiveInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const savingIdsRef = useRef(new Set());
  const toast = useToast();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!activeInput.trim() || isLoading) return;

    const userMsg = activeInput.trim();
    setActiveInput("");

    const newUserMessage = {
      id: Date.now(),
      role: "user",
      content: userMsg,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const lower = userMsg.toLowerCase();
      if (lower.startsWith("spent") || lower.includes("$") || lower.includes("₹") || lower.includes("price")) {
        const parsed = await parseExpense(userMsg, categories);
        if (parsed && parsed.amount) {
          const aiResponse = {
            id: Date.now() + 1,
            role: "assistant",
            content: `Detected entry: ${parsed.name} for ${currency}${parsed.amount} under ${parsed.category}. Confirm below to log it.`,
            timestamp: new Date(),
            data: parsed,
          };
          setMessages((prev) => [...prev, aiResponse]);
          setIsLoading(false);
          return;
        }
      }

      const response = await chatWithAI(userMsg, expenses, currency);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: response,
          timestamp: new Date(),
        },
      ]);
    } catch {
      toast.error("Assistant request failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const confirmExpense = async ({ id, data }) => {
    // The ref blocks a second click that lands before the button re-renders as disabled.
    if (savingIdsRef.current.has(id)) return;
    savingIdsRef.current.add(id);

    const setSaveStatus = (saveStatus) =>
      setMessages((prev) => prev.map((msg) => (msg.id === id ? { ...msg, saveStatus } : msg)));

    setSaveStatus("saving");
    const saved = await addExpense(data);
    if (!saved) {
      savingIdsRef.current.delete(id);
      setSaveStatus(null);
      return;
    }
    setSaveStatus("saved");

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 2,
        role: "assistant",
        content: `Added "${data.name}" (${currency}${data.amount}) to your ledger.`,
        timestamp: new Date(),
      },
    ]);

    toast.success("Transaction added from assistant");
  };

  return (
    <div className="ai-assistant-wrapper">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label="ExoVault spending assistant"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="ai-chat-window"
          >
            <div className="ai-chat-header">
              <div className="ai-header-info">
                <div className="ai-avatar-glow" aria-hidden="true">
                  <Bot size={18} />
                </div>
                <div>
                  <h4 className="ai-chat-title">Ledger Assistant</h4>
                  <span
                    className="ai-online-status"
                    style={{ color: isDemoMode ? "var(--warning)" : "var(--success)" }}
                  >
                    {isDemoMode ? "Demo parser" : "Gemini connected"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="ai-close-btn"
                aria-label="Close assistant"
              >
                <X size={18} />
              </button>
            </div>

            <div className="ai-chat-body">
              {messages.map((msg) => (
                <div key={msg.id} className={`ai-message-row ${msg.role}`}>
                  <div className="ai-message-bubble">
                    <div className="ai-message-content">
                      {msg.content.split("\n").map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                    {msg.data && (
                      <button
                        type="button"
                        onClick={() => confirmExpense(msg)}
                        disabled={Boolean(msg.saveStatus)}
                        className="ai-add-btn"
                      >
                        <Plus size={14} aria-hidden="true" />
                        <span>
                          {msg.saveStatus === "saved"
                            ? "Added"
                            : msg.saveStatus === "saving"
                              ? "Adding..."
                              : "Add transaction"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="ai-message-row assistant">
                  <div className="ai-message-bubble loading">
                    <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                    <span>Checking your ledger...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSend} className="ai-chat-input-area">
              <input
                ref={inputRef}
                value={activeInput}
                onChange={(e) => setActiveInput(e.target.value)}
                placeholder="Ask about spending or log an expense..."
                aria-label="Message ledger assistant"
                className="ai-input-field"
              />
              <button
                type="submit"
                disabled={isLoading || !activeInput.trim()}
                className="ai-send-btn"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`ai-toggle-bubble ${isOpen ? "open" : ""}`}
        aria-label={isOpen ? "Close ledger assistant" : "Open ledger assistant"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={22} /> : <MessageSquare size={22} />}
      </motion.button>
    </div>
  );
};

export default AIAssistant;
