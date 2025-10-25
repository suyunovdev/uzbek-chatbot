import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import { Message } from './types';
import { ChatMessage } from './components/ChatMessage';
import { TypingIndicator } from './components/TypingIndicator';

const SendIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-6 h-6"
  >
    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
  </svg>
);

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const chatRef = useRef<Chat | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initializeChat = async () => {
      try {
        if (!process.env.API_KEY) {
          throw new Error("API_KEY environment variable not set. Please ensure it is configured.");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const chat = ai.chats.create({
          model: 'gemini-2.5-flash',
          config: {
            systemInstruction: "Siz faqat o'zbek tilida muloqot qiladigan samimiy va yordamchi AI assistentisiz. Barcha javoblaringiz o'zbek tilida bo'lishi shart. Foydalanuvchi boshqa tilda yozsa ham, o'zbek tilida javob bering.",
          },
        });
        chatRef.current = chat;

        const response = await chat.sendMessage({ message: "Assalomu alaykum! O'zingizni qisqacha tanishtiring." });
        
        setMessages([{ role: 'model', content: response.text }]);
      } catch (err) {
        console.error(err);
        if (err instanceof Error) {
           setError(`Chatni ishga tushirishda xatolik: ${err.message}`);
        } else {
           setError('An unexpected error occurred during chat initialization.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    initializeChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chatRef.current) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await chatRef.current.sendMessage({ message: userMessage.content });
      const modelMessage: Message = { role: 'model', content: response.text };
      setMessages((prev) => [...prev, modelMessage]);
    } catch (err) {
      console.error(err);
      setError('Javob olishda xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.');
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
      <header className="p-4 border-b dark:border-gray-700 shadow-md bg-white dark:bg-gray-800 flex-shrink-0">
        <h1 className="text-2xl font-bold text-center text-blue-600 dark:text-blue-400">
          Uzbek AI Chat
        </h1>
      </header>
      
      <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.map((msg, index) => (
            <ChatMessage key={index} message={msg} />
          ))}
          {isLoading && messages.length > 0 && <TypingIndicator />}
          {error && (
              <div className="flex justify-center">
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative" role="alert">
                      <strong className="font-bold">Xatolik! </strong>
                      <span className="block sm:inline">{error}</span>
                  </div>
              </div>
          )}
        </div>
      </main>

      <footer className="p-4 bg-white dark:bg-gray-800 border-t dark:border-gray-700 flex-shrink-0">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2 md:space-x-4 max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Xabar yozing..."
            disabled={isLoading}
            className="flex-1 p-3 border rounded-full bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </form>
      </footer>
    </div>
  );
};

export default App;
