import { useState, useCallback, useRef } from "react";
import { sendMessage, uploadPDF, saveConversation, loadConversation } from "../services/api";

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [conversationTitle, setConversationTitle] = useState(null);
  const savingRef = useRef(false);

  const autoSave = useCallback(async (msgs, convoId) => {
    if (savingRef.current || msgs.length < 2) return convoId;
    savingRef.current = true;
    try {
      const result = await saveConversation(convoId, null, msgs);
      if (result.id && !convoId) {
        setConversationId(result.id);
        setConversationTitle(result.title);
        return result.id;
      }
      return convoId;
    } catch {} finally {
      savingRef.current = false;
    }
    return convoId;
  }, []);

  const send = useCallback(async (text, file) => {
    setIsLoading(true);
    setError(null);

    try {
      let userContent = text;
      let displayContent = text;
      let fileInfo = null;

      if (file) {
        const uploadResult = await uploadPDF(file);
        if (uploadResult.warning) { setError(uploadResult.warning); setIsLoading(false); return; }
        fileInfo = { name: file.name, size: file.size };
        displayContent = text || `Uploaded: ${uploadResult.filename}`;
        userContent = `[PDF: "${uploadResult.filename}" (${uploadResult.pages} pages)]\n\n---\n${uploadResult.text}\n---\n\n${text || "What can you tell me about this document?"}`;
      }

      const userMessage = { role: "user", content: userContent, displayContent, timestamp: Date.now(), file: fileInfo };
      const updated = [...messages, userMessage];
      setMessages(updated);

      const result = await sendMessage(updated);
      const allMsgs = [...updated, {
        role: "assistant", content: result.text, displayContent: result.text,
        toolsUsed: result.toolsUsed, usage: result.usage, timestamp: Date.now(),
      }];
      setMessages(allMsgs);

      // Auto-save after each exchange
      await autoSave(allMsgs, conversationId);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [messages, conversationId, autoSave]);

  const loadChat = useCallback(async (id) => {
    setError(null);
    try {
      const data = await loadConversation(id);
      if (data?.conversation) {
        setMessages(data.conversation.messages || []);
        setConversationId(data.conversation.id);
        setConversationTitle(data.conversation.title);
      }
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    setConversationTitle(null);
    setError(null);
  }, []);

  return {
    messages, isLoading, error,
    conversationId, conversationTitle,
    send, clearChat, loadChat,
  };
}
