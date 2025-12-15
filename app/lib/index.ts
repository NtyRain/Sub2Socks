import { JSONFile } from "lowdb/node";
import { DB_FILE } from "../const";
import { Low } from "lowdb";
import { IDB } from "../interface";

const adapter = new JSONFile<IDB>(DB_FILE);
const db = new Low<IDB>(adapter, {
  originData: {
    "allow-lan": false,
    dns: {
      enable: true,
      "enhanced-mode": "",
      "fake-ip-range": "",
      "default-nameserver": [],
      nameserver: [],
    },
    listeners: [],
    proxies: [],
  },
  renderList: [],
  startPort: 52000,
  endPort: 0,
});

export { db };
