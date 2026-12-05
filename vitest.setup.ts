import nodeConsole from "node:console";

// Since iframe loading is disabled in the happy-dom environment, we have to filter out the warnings  when an iframe is encountered. => https://github.com/patrickkuei/cyberui-templates/pull/56/changes#diff-d16e219a8b6849014f20ad98aca68f0398084b8c954049c4f025d403e5471c5bR40-R41
function dropIframeReports(target: Console) {
  const reportError = target.error.bind(target);
  target.error = (...args: unknown[]) => {
    if (args.some((arg) => String(arg).includes("Iframe page loading is disabled"))) return;
    reportError(...args);
  };
}
dropIframeReports(console);
if (nodeConsole !== console) dropIframeReports(nodeConsole);
