export const familyKeys = {
  all: ['families'] as const,
  detail: (fid: string) => ['families', fid, 'detail'] as const,
  members: (fid: string) => ['families', fid, 'members'] as const,
  invitations: (fid: string) => ['families', fid, 'invitations'] as const,
};
