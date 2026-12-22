import api from "./api.service";

export interface SystemInfo {
  used: number;
  total: number;
}

const getSystemInfo = async (): Promise<SystemInfo | null> => {
  return (await api.get("system/info")).data;
};

const isScannerMissing = async (): Promise<boolean> => {
  return (await api.get("clamav/status")).data.missing;
};

export default { getSystemInfo, isScannerMissing };
