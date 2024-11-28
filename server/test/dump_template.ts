import {dump} from "js-yaml"
import {loadTemplate} from "../src/util/generate"

const s = dump(loadTemplate())
import * as fs from "fs"
fs.writeFileSync("custom_template.yaml",s,"utf-8")