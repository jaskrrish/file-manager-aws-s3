import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3"
import {getSignedUrl} from "@aws-sdk/s3-request-presigner"

const client = new S3Client({
    credentials: {
        accessKeyId: process.env.NEXT_AWS_ACCESS_KEY as string,
        secretAccessKey: process.env.NEXT_AWS_SECRET_KEY as string,
    },
    region: 'eu-north-1' 
})

export async function GET(request: NextRequest) {
    const key = request.nextUrl.searchParams.get('key')

    if (!key) throw new Error("˚Key is required")

    const command = new PutObjectCommand({
        Bucket: 'file-s3-bucket-jas',
        Key: key,
    })

    const url = await getSignedUrl(client, command, {expiresIn: 3600})

    return NextResponse.json({url})
}
