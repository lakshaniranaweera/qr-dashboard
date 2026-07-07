export default function AgreementModal({ text }: { text: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="max-h-[85vh] max-w-[60vw] overflow-auto whitespace-pre-wrap rounded-2xl bg-white p-[2vw] text-[1.4vw] leading-relaxed text-black shadow-2xl">
        {text}
      </div>
    </div>
  );
}
