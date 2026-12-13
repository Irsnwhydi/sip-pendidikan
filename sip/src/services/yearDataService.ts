import { getState } from "./_core";

export const yearDataService = {
  list: async (tahunAjaran?: string) => (tahunAjaran ? getState().yearData.filter((y) => y.tahunAjaran === tahunAjaran) : getState().yearData),
  years: async () => getState().tahunAjaran,
};
