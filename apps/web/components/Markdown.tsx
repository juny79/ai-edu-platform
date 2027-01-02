import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  // 넓은 표와 코드는 화면 전체가 아니라 그 안에서만 옆으로 움직입니다.
  table: ({ node, ...props }) => (
    <div className="scroll" tabIndex={0} role="group" aria-label="표">
      <table {...props} />
    </div>
  ),
  pre: ({ node, children }) => {
    const code = node?.children[0];
    const classes = code?.type === "element" ? code.properties.className : undefined;
    const output = Array.isArray(classes) && classes.includes("language-output");
    return (
      <div className={output ? "code output" : "code"}>
        {output && <span className="code-label">출력</span>}
        <pre tabIndex={0}>{children}</pre>
      </div>
    );
  },
  a: ({ node, href = "", ...props }) => (
    <a href={href} {...(/^https?:/.test(href) && { target: "_blank", rel: "noreferrer" })} {...props} />
  ),
};

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** 보기처럼 문장 안에 들어가는 짧은 글 */
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown allowedElements={["code", "strong", "em"]} unwrapDisallowed>
      {children}
    </ReactMarkdown>
  );
}
