import * as cdk from 'aws-cdk-lib'
import * as s3 from 'aws-cdk-lib/aws-s3'
import { Construct } from 'constructs'

export class StorageStack extends cdk.Stack {
  public readonly filesBucket: s3.Bucket

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props)

    this.filesBucket = new s3.Bucket(this, 'BarrettFilesBucket', {
      bucketName: `barrett-financial-portal-files-${this.account}-${this.region}`,
      versioned: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
          maxAge: 3600,
        },
      ],
      lifecycleRules: [
        {
          id: 'expire-temp-uploads',
          prefix: 'temp/',
          expiration: cdk.Duration.days(1),
        },
        {
          id: 'expire-textract-results',
          prefix: 'textract-results/',
          expiration: cdk.Duration.days(30),
        },
        {
          id: 'transition-old-reports',
          prefix: 'reports/',
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: cdk.Duration.days(90),
            },
            {
              storageClass: s3.StorageClass.GLACIER,
              transitionAfter: cdk.Duration.days(365),
            },
          ],
        },
        {
          id: 'noncurrent-version-cleanup',
          noncurrentVersionExpiration: cdk.Duration.days(30),
        },
      ],
    })

    new cdk.CfnOutput(this, 'BucketName', {
      value: this.filesBucket.bucketName,
      exportName: 'BarrettFilesBucketName',
    })
    new cdk.CfnOutput(this, 'BucketArn', {
      value: this.filesBucket.bucketArn,
      exportName: 'BarrettFilesBucketArn',
    })
  }
}
