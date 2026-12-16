import { isRenderableContent } from "../config/env.mjs";

export default {
  eleventyComputed: {
    permalink(data) {
      if (!data.item?.url || !isRenderableContent(data.item)) {
        return false;
      }

      return `${data.item.url}raw.txt`;
    },
  },
};
