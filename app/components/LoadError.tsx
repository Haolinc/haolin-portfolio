export default function LoadError({ message, onRetry }: { message: string, onRetry: () => void }){
    return (
        <div role="alert" className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-ink-soft">{message}</p>
            <button type="button" onClick={onRetry} className="button-secondary text-sm px-4! py-2!">Try again</button>
        </div>
    );
}
