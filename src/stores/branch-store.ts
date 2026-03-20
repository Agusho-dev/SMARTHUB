import { create } from 'zustand'

interface BranchStore {
  orgId: string | null
  orgSlug: string | null
  selectedBranchId: string | null
  setOrg: (orgId: string, orgSlug: string) => void
  setSelectedBranchId: (id: string | null) => void
}

export const useBranchStore = create<BranchStore>((set) => ({
  orgId: null,
  orgSlug: null,
  selectedBranchId: null,
  setOrg: (orgId, orgSlug) => set({ orgId, orgSlug }),
  setSelectedBranchId: (id) => set({ selectedBranchId: id }),
}))
