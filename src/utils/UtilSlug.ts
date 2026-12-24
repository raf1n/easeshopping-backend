import { nanoid } from "nanoid";

export class UtilSlug {
  static getUniqueId(name: string = "") {
    return `${name
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .toLowerCase()
      .split(" ")
      .join("_")
      .concat("_")}${nanoid()}`;
  }
}
