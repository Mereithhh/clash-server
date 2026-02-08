import { message } from "antd";
import axios from "axios";
axios.interceptors.response.use(
  (res) => {
    return res;
  },
  (err) => {
    if (err.response.status === 401 || err.response.status === 403) {
      message.error("登录过期，请重新登录");
      setTimeout(() => {
        localStorage.removeItem("token");
        window.location.href = "/";
      }, 500);
    }
    return Promise.reject(err);
  }
);
axios.interceptors.request.use((req) => {
  req.headers.token = localStorage.getItem("token");
  return req;
});
export const getNodes = async () => {
  const { data } = await axios.get("/api/node");
  return data;
};
export const addNode = async (node: any) => {
  const { data } = await axios.post("/api/node", node);
  return data;
};
export const batchEditNode = async (body: any) => {
  const { data } = await axios.post("/api/node/edit/batch", body);
  return data;
};
export const batchEditTags = async (body: any) => {
  const { data } = await axios.post("/api/node/tag/batch", body);
  return data;
};
export const batchDeleteNode = async (body: any) => {
  const { data } = await axios.post("/api/node/delete/batch", body);
  return data;
};
export const deleteNode = async (id: string) => {
  const { data } = await axios.delete("/api/node/" + id);
  return data;
};
export const updateNode = async (id: string, node: any) => {
  const { data } = await axios.put("/api/node/" + id, node);
  return data;
};
export const login = async (dto: any) => {
  const { data } = await axios.post("/api/login/", dto);
  return data;
};
export interface GetSubConfig {
  proxyId?: string;
  withCorp: boolean;
  withGroup: boolean;
  subType: "single" | "all" | "custom";
}
export const getSub = async (option: GetSubConfig) => {
  const { data } = await axios.post("/api/sub", option);
  return data;
};
export const getGroup = async () => {
  const { data } = await axios.get("/api/group", {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const addGroup = async (group: any) => {
  const { data } = await axios.post("/api/group", group, {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const deleteGroup = async (id: string) => {
  const { data } = await axios.delete("/api/group/" + id);
  return data;
};
export const updateGroup = async (id: string, group: any) => {
  const { data } = await axios.put("/api/group/" + id, group);
  return data;
};

export const getRule = async () => {
  const { data } = await axios.get("/api/rule", {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const addRule = async (group: any) => {
  const { data } = await axios.post("/api/rule", group, {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const deleteRule = async (id: string) => {
  const { data } = await axios.delete("/api/rule/" + id);
  return data;
};
export const updateRule = async (id: string, group: any) => {
  const { data } = await axios.put("/api/rule/" + id, group);
  return data;
};
export const getTemplate = async (name: string) => {
  const { data } = await axios.get("/api/template/" + name);
  return data;
};
export const createTemplate = async (template: any) => {
  const { data } = await axios.post("/api/template", template);
  return data;
};
export const deleteTemplate = async (id: any) => {
  const { data } = await axios.delete("/api/template/" + id);
  return data;
};
export const getAllTemplate = async () => {
  const { data } = await axios.get("/api/template/all");
  return data;
};
export const updateTemplate = async (id: string, group: any) => {
  const { data } = await axios.put("/api/template/" + id, group);
  return data;
};
export const getCustomSubList = async () => {
  const { data } = await axios.get("/api/sub/custom");
  return data;
};
export const importNodesFormContent = async (content: string) => {
  const { data } = await axios.post("/api/node/import", { content });
  return data;
};
export const createCustomSub = async (group: {
  name: string;
  groupIds: string[];
  proxyIds: string[];
  excludeTags: string[];
}) => {
  const { data } = await axios.post("/api/sub/custom", group);
  return data;
};
export const updateCustomSub = async (
  id: string,
  group: {
    name: string;
    groupIds: string[];
    proxyIds: string[];
    excludeTags: string[];
  }
) => {
  const { data } = await axios.put("/api/sub/custom/" + id, group);
  return data;
};
export const deleteCustomSub = async (id: string) => {
  const { data } = await axios.delete("/api/sub/custom/" + id);
  return data;
};
export const getAllTags = async () => {
  const { data } = await axios.get("/api/node/tag");
  return data;
};
export const getConfigByType = async (type: string) => {
  const { data } = await axios.get("/api/config/" + type);
  return data;
};
export const updateConfigByType = async (type: string, dto: any) => {
  const { data } = await axios.put("/api/config/" + type, dto);
  return data;
};

export const getPlanes = async () => {
  const { data } = await axios.get("/api/plane", {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const addPlane = async (group: any) => {
  const { data } = await axios.post("/api/plane", group, {
    headers: {
      token: localStorage.getItem("token"),
    },
  });
  return data;
};
export const deletePlane = async (id: string) => {
  const { data } = await axios.delete("/api/plane/" + id);
  return data;
};
export const updatePlane = async (id: string, group: any) => {
  const { data } = await axios.put("/api/plane/" + id, group);
  return data;
};
export const validateSub = async (path: string) => {
  const { data } = await axios.post("/api/sub/validate/" + path);
  return data;
};
