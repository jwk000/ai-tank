import { PROTOCOL_VERSION, PACKAGE_NAME } from "@tank-io/common";

const root = document.getElementById("app");
if (root) {
    root.textContent = `${PACKAGE_NAME} ready · protocol v${PROTOCOL_VERSION}`;
}
