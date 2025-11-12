import { NextRequest, NextResponse } from "next/server";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3"

const client = new S3Client({
    credentials: {
        accessKeyId: process.env.NEXT_AWS_ACCESS_KEY as string,
        secretAccessKey: process.env.NEXT_AWS_SECRET_KEY as string,
    },
    region: 'eu-north-1' 
})

export async function GET(request: NextRequest) {
    const prefix = request.nextUrl.searchParams.get('prefix') ?? ""
    const command = new ListObjectsV2Command({
        Bucket: 'file-s3-bucket-jas',
        Delimiter: "/",
        Prefix: prefix,
    })

    const result = await client.send(command);
    console.log(result)

    const rootFiles = result.Contents?.map(e => ({
        Key: e.Key,
        Size: e.Size,
        LastModified: e.LastModified,
    }))
    
    const rootFolders = result.CommonPrefixes?.map((e)=> e.Prefix) || []

    return NextResponse.json({
        files: rootFiles, 
        folders: rootFolders
    })
}
