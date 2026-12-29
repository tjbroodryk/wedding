/** Who a guest is linked to, and so can RSVP for. */
export type GuestLinks = {
  /** Other people on the guest list. */
  guestIds: string[];
  /** Also a +1 who isn't on the list, who the guest names when they reply. */
  plusOne: boolean;
};

const PLUS_ONE = "plusOne";

/** As text, because that's all a cell in the guest table can hold. The same links always match. */
export const formatLinks = ({ guestIds, plusOne }: GuestLinks): string =>
  [...guestIds.toSorted(), ...(plusOne ? [PLUS_ONE] : [])].join(",");

export function parseLinks(text: string): GuestLinks {
  const parts = text.split(",").filter(Boolean);
  return {
    guestIds: parts.filter((part) => part !== PLUS_ONE),
    plusOne: parts.includes(PLUS_ONE),
  };
}
