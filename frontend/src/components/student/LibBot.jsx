import { useEffect, useRef, useState } from "react";
import { buttonClass, fieldClass, panelClass, primaryClass } from "./StudentUI";
import { currentLoans, formatDate, formatFine, libraryHours, loanTotals } from "../../pages/student/studentUtils";

const suggestions = ["Find a book", "Check my due books", "Library timings", "How to borrow a book?"];

function answer(question, loanItems) {
  const text = question.toLowerCase();
  if (/\b(find|search|availability|available)\b/.test(text)) {
    return "Open Browse Books to search by title, author, ISBN, publisher, or category. Use the availability filter to find books with copies in stock.";
  }
  if (/\b(timing[s]?|hours|open|closed?)\b/.test(text)) {
    return (libraryHours() ? "The library is currently open." : "The library is currently closed according to its regular hours.") +
      "\nMonday to Saturday: 8:00 AM to 8:00 PM. Sunday: Closed.";
  }
  if (/\b(wishlist|save)\b/.test(text)) {
    return "Add books to your Wishlist from Browse Books or Book Details. The wishlist is saved in this browser for your student account.";
  }
  if (/\b(profile|account)\b|student id/.test(text)) {
    return "See Profile for your institutional ID, email, and any additional details available from your account.";
  }
  if (/\b(due|overdue|borrowed|issued|fine[s]?|penalty)\b/.test(text)) {
    if (!loanItems) return "Your loan data is currently unavailable. Check My Books and try again.";
    const loans = currentLoans(loanItems);
    if (/\b(fine[s]?|penalty)\b/.test(text)) {
      return "Your current total fine is " + formatFine(loanTotals(loans).fine) + ". See My Books for individual loans.";
    }
    if (!loans.length) return "You currently have no issued books.";
    return loans.map((loan) => {
      const title = loan.book?.title || "Book information unavailable";
      return loan.status === "overdue" ? title + " — Overdue. Fine: " + formatFine(loan.fineAmount ?? loan.fine)
        : title + " — Due " + formatDate(loan.dueDate);
    }).join("\n");
  }
  if (/\b(borrow|issue|request)\b/.test(text)) {
    return "Find a book in Browse Books, check its availability, and open its details for the rack and shelf. Submit a request for librarian review, or ask the librarian about issuing the book.";
  }
  return "I can help with finding books, availability, current loans, due dates, fines, your wishlist, and library timings.";
}

export default function LibBot({ loanItems }) {
  const [visible, setVisible] = useState(true);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const latest = useRef(null);

  useEffect(() => {
    if (messages.length && latest.current) latest.current.scrollTop = latest.current.scrollHeight;
  }, [messages, visible]);

  function ask(value) {
    const prompt = value.trim();
    if (!prompt) return;
    const response = answer(prompt, loanItems);
    setMessages((previous) => [...previous, { id: previous.length + 1, prompt, response }]);
    setQuestion("");
  }

  return <section id="libbot" className={panelClass}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-bold">🤖 LibBot Assistant</h2>
      <button className={buttonClass} onClick={() => setVisible(!visible)} aria-expanded={visible} aria-controls="libbot-chat">
        {visible ? "Hide chat" : "Show chat"}
      </button>
    </div>
    {visible && <div id="libbot-chat">
      <p className="mb-2 text-xs text-slate-600">Scripted help for common library questions.</p>
      <div ref={latest} role="log" aria-label="LibBot conversation" className="max-h-64 overflow-y-auto rounded-lg bg-[#f4f7fb] p-3 text-sm">
        <p className="rounded-lg bg-white p-2">Hi! Ask me about books, due dates, fines, or library hours.</p>
        {messages.map(({ id, prompt, response }) => <div className="mt-2 grid gap-2" key={id}>
          <p className="ml-3 break-words rounded-lg bg-[#e8f1ff] p-2"><strong>You</strong> {prompt}</p>
          <p className="mr-3 whitespace-pre-line break-words rounded-lg bg-white p-2"><strong>LibBot</strong> {response}</p>
        </div>)}
      </div>
      <div className="my-3 flex flex-wrap gap-1">
        {suggestions.map((item) => <button className={buttonClass} onClick={() => ask(item)} key={item}>{item}</button>)}
      </div>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); ask(question); }}>
        <input className={fieldClass + " w-full"} aria-label="Ask LibBot" placeholder="Ask LibBot…"
          value={question} onChange={(event) => setQuestion(event.target.value)} />
        <button className={primaryClass} disabled={!question.trim()}>Send</button>
      </form>
    </div>}
  </section>;
}
