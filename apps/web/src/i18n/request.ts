import { getRequestConfig } from "next-intl/server";
import messages from "../../messages/en.json";

// One language for now. Hindi and Telugu add a file each and a lookup here (milestone 9).
export default getRequestConfig(async () => ({ locale: "en", messages, timeZone: "UTC" }));
