import { MongoClient } from 'mongodb';

async function findSubsWithoutSubType() {
  // MongoDB 连接 URL
  const mongoUrl = 'mongodb://mereith:XV6Wj8tCUUNp3B5otmz3XgSgx@sy.mereith.top:40017/clash-server?authSource=admin';
  
  try {
    // 建立连接
    const client = await MongoClient.connect(mongoUrl);
    const db = client.db("clash-server");
    
    // 查询 subs 集合中不包含 subType 字段的文档
    const subs = await db.collection('subs').find({
      subType: { $exists: false }
    }).toArray();
    
    // 删除这些
    await db.collection('subs').deleteMany({
      subType: { $exists: false }
    })
    // 打印结果
    console.log('找到的文档数量:', subs.length);
    console.log('删除的文档数量:', subs.length);

    // 请你帮我找到 subType 为 custom 的文档，并更新 templateId 为 6748985538865d6b2a1338d3

    await db.collection('subs').updateMany({
      subType: 'custom'
    }, { $set: { templateId: '6748985538865d6b2a1338d3' } })

    const homeSubs = await db.collection('subs').find({
        subType: 'custom'
      }).toArray()
    console.log('更新后的 custom 文档数量:', homeSubs.length);

    await db.collection('subs').updateMany({
        subType: 'all'
      }, { $set: { templateId: '642d6d673d4262dc7bdd56a2' } })
  
    const allSubs = await db.collection('subs').find({
        subType: 'all'
    }).toArray()
    console.log('更新后的 custom 文档数量:', allSubs.length);


    await client.close()
  } catch (error) {
    console.error('连接 MongoDB 失败:', error);
  }

}

findSubsWithoutSubType();
