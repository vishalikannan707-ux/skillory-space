const faqs = [
  ["What is Skillory Space?", "A digital learning platform for structured technology education and practical resources."],
  ["Does Skillory Space guarantee jobs or internships?", "No. Learning outcomes depend on individual effort; we do not make placement guarantees."],
  ["Can I download free resources?", "Yes, free resources will be available through controlled download flows."],
];

export default function FAQPage() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-4xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Support</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">Frequently asked questions</h1>
      <div className="mt-10 divide-y divide-burgundy/10 border-y border-burgundy/10">
        {faqs.map(([question, answer]) => (
          <details key={question} className="py-5">
            <summary className="cursor-pointer font-bold text-ink">{question}</summary>
            <p className="mt-3 leading-7 text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
