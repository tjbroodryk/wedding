const LIST = new Intl.ListFormat("en-GB");

/** "Tom", "Tom and Una" or "Tom, Una and Sam". */
export const listNames = (names: readonly string[]) => LIST.format(names);
