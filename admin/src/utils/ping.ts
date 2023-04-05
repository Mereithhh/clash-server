export async function ping3(address: string) {
  const result = [];
  for (let i = 0; i < 3; i++) {
    result.push(await ping(address));
  }
  return result[2]
}
export function ping(address: string) {
  return new Promise((resolve, reject) => {
    const src = `http://${address}`
    console.log('ping', address, src);
    var img = new Image();
    var start = new Date().getTime();
    img.src = src;
    img.onload = () => {
      var end = new Date().getTime();
      resolve(end - start);
    };
    img.onerror = () => {
      var end = new Date().getTime();
      resolve(end - start)
    };
    setTimeout(() => {
      reject('timeout')
    }, 2000)
  });
}

