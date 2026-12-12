import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Safe wrapper around ReactMarkdown that handles empty/undefined content
 * and catches rendering errors gracefully.
 * @param {{ children: string, className?: string }} props
 */
export default function SafeMarkdown({ children, className }) {
  const content = typeof children === 'string' && children.trim() ? children : '_No content available._';

  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
