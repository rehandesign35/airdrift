const fs = require("node:fs/promises");
const path = require("node:path");
const { constants } = require("node:fs");
const { createHash } = require("node:crypto");

async function digest(file, signal) {
  const handle = await fs.open(file,"r");
  try {
    const hash = createHash("sha256");
    for await (const chunk of handle.createReadStream({signal,autoClose:false})) hash.update(chunk);
    return hash.digest("hex");
  } finally { await handle.close(); }
}

// Use native pickers for both endpoints. Never interpret model text as a path.
async function manageFile(action, dialog, signal) {
  const pick = async (kind,title) => {
    const result = await dialog.showOpenDialog({title,properties:[kind]});
    signal.throwIfAborted();
    if (result.canceled || result.filePaths.length!==1) return null;
    return result.filePaths[0];
  };
  const source = await pick("openFile","Choose a file");
  if (!source) return "Cancelled";
  const info = await fs.lstat(source);
  if (!info.isFile()) return "Choose a regular file";
  if (action === "file info") return path.basename(source)+" · "+info.size+" bytes · "+info.mtime.toLocaleString();
  if (action !== "copy file") return "Cancelled";
  const directory = await pick("openDirectory","Choose a destination folder");
  if(!directory) return "Cancelled";
  const dest=path.join(directory,path.basename(source));
  const answer=await dialog.showMessageBox({type:"question",message:"Copy this file?",detail:source+"\n→ "+dest,buttons:["Cancel","Copy"],cancelId:0,defaultId:0});
  signal.throwIfAborted();
  if(answer.response!==1) return "Cancelled";
  await fs.copyFile(source,dest,constants.COPYFILE_EXCL);
  const [a,b] = await Promise.all([digest(source,signal),digest(dest,signal)]);
  return a===b ? "Verified copy · "+dest : "Copy could not be verified";
}
module.exports={manageFile};
