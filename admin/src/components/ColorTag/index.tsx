import { Tag } from "antd"

export const DelayTag = ({ delay }: { delay: number }) => {
  const colorMap = {
    50: "rgb(36, 170, 29)",
    100: "rgb(66, 221, 63)",
    150: "rgb(190, 246, 99)",
    200: "rgb(246, 152, 51)",
    100000: "rgb(230, 22, 16)"
  }
  for (const [key, val] of Object.entries(colorMap)) {
    if (delay <= parseInt(key)) {
      return <Tag color={val}>{delay} ms</Tag>
    }
  }
  return <Tag color="gray">{delay} ms</Tag>
}

export const DownloadSpeedTag = ({ speed }: { speed: number }) => {
  const colorMap1: any = {
    "800": "rgb(36, 170, 29)",
    "500": "rgb(66, 221, 63)",
    "200": "rgb(190, 246, 99)",
    "10": "rgb(246, 152, 51)",
    "0": "rgb(230, 22, 16)"
  };
  if (speed >= 800) {
    return <Tag color={colorMap1["800"]}>{speed} M</Tag>
  } else if (speed >= 400) {
    return <Tag color={colorMap1["500"]}>{speed} M</Tag>
  } else if (speed >= 200) {
    return <Tag color={colorMap1["200"]}>{speed} M</Tag>
  } else if (speed >= 10) {
    return <Tag color={colorMap1["10"]}>{speed} M</Tag>
  } else if (speed >= 0) {
    return <Tag color={colorMap1["0"]}>{speed} M</Tag>
  } else {
    return <Tag color="gray">{speed} M</Tag>
  }
}
export const UploadSpeedTag = ({ speed }: { speed: number }) => {
  const colorMap2: any = {
    "80": "rgb(36, 170, 29)",
    "50": "rgb(66, 221, 63)",
    "30": "rgb(190, 246, 99)",
    "10": "rgb(246, 152, 51)",
    "0": "rgb(230, 22, 16)"
  }
  if (speed >= 80) {
    return <Tag color={colorMap2["80"]}>{speed} M</Tag>
  } else if (speed >= 50) {
    return <Tag color={colorMap2["50"]}>{speed} M</Tag>
  } else if (speed >= 30) {
    return <Tag color={colorMap2["30"]}>{speed} M</Tag>
  } else if (speed >= 10) {
    return <Tag color={colorMap2["10"]}>{speed} M</Tag>
  } else if (speed >= 0) {
    return <Tag color={colorMap2["0"]}>{speed} M</Tag>
  } else {
    return <Tag color="gray">{speed} M</Tag>
  }
}