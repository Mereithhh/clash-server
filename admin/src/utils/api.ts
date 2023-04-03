import axios from "axios";
export const getNodes = async () => {
  const { data } = await axios.get("/api/node", {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}
export const addNode = async (node: any) => {
  const { data } = await axios.post("/api/node", node, {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}
export const deleteNode = async (id: string) => {
  const { data } = await axios.delete("/api/node/" + id, {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}
export const updateNode = async (id: string, node: any) => {
  const { data } = await axios.put("/api/node/" + id, node, {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}
export const login = async (dto: any) => {
  const { data } = await axios.post("/api/login/", dto, {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}
export const getSub = async (option: {
  proxyId?: string;
  withCorp: boolean;
  withGroup: boolean;
}) => {
  const { data } = await axios.post("/api/sub", option, {
    headers: {
      token: localStorage.getItem("token")
    }
  })
  return data;
}