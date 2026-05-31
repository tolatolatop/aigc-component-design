import { artifacts, textVersions } from "./data";
import { getVersionResourceKey } from "./aigcUri";
import { AigcResourceRegistry } from "./resourceRegistry";

const scriptResourceKey = getVersionResourceKey("aigc://sessions/s_123/versions/text/script/confirmed");

export const aigcResourceRegistry = new AigcResourceRegistry(artifacts, {
  versionsByResourceKey: scriptResourceKey ? new Map([[scriptResourceKey, textVersions]]) : undefined,
  defaultVersionIdByResourceKey: scriptResourceKey ? new Map([[scriptResourceKey, textVersions[4]?.id ?? textVersions[0]?.id]]) : undefined,
});
