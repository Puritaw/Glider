# Node Relay Mission Lab

## Open the website

Double-click `start.cmd` or open `index.html` to use the offline simulator.

For Web Serial, run `start-localhost.cmd` with Node.js installed, then use Chrome or Edge at http://localhost:5173. Keep the server window open while using it.

## Simulator

Choose one of three scenarios. Add a node by clicking the map, use Move to drag a relay, and use the red cross to remove it. The node list controls relay availability and the glider's simulated mode. Send SOS runs a shortest-hop BFS. Reset mission restores the scenario. After a failed attempt, restoring the route can earn a recovery bonus.

## Hardware dashboard

Connect GCS opens the serial-port picker. The page expects 115200 baud and one JSON object per line. Node status is considered stale after 15 seconds without an update. The graph draws links only from reported transmission paths. Hardware and simulation data remain separate.

Example JSON line:

```json
{"node_id":"GL1","node_role":"Glider Relay","node_status":"online","operating_mode":"RELAY MODE","packet_id":"P001","sos_message":"SOS","source":"Rescue Team","destination":"GCS","transmission_path":["Rescue Team","GL1","GCS"],"hop_count":2,"delivery_status":"DELIVERED","event_timestamp":"2026-12-24T10:00:00Z"}
```

The firmware must report node roles, modes, and periodic node events for accurate live status. The example is documentation only. The dashboard does not inject it as hardware data.
