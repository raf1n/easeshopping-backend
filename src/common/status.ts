/** Whether a record is shown or usable. Shared by accounts and catalogue records. */
export const STATUSES = ['active', 'inactive'] as const;
export type Status = (typeof STATUSES)[number];
