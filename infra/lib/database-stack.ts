import * as cdk from 'aws-cdk-lib'
import * as ec2 from 'aws-cdk-lib/aws-ec2'
import * as rds from 'aws-cdk-lib/aws-rds'
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager'
import { Construct } from 'constructs'

export class DatabaseStack extends cdk.Stack {
  public readonly dbCluster: rds.DatabaseCluster
  public readonly dbSecret: secretsmanager.ISecret
  public readonly vpc: ec2.Vpc
  public readonly lambdaSecurityGroup: ec2.SecurityGroup

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props)

    // VPC with private isolated subnets for the DB
    this.vpc = new ec2.Vpc(this, 'BarrettVpc', {
      maxAzs: 2,
      subnetConfiguration: [
        { name: 'public',   subnetType: ec2.SubnetType.PUBLIC,          cidrMask: 24 },
        { name: 'private',  subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS, cidrMask: 24 },
        { name: 'isolated', subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
    })

    // Security group for Lambda functions
    this.lambdaSecurityGroup = new ec2.SecurityGroup(this, 'LambdaSG', {
      vpc: this.vpc,
      description: 'Security group for Barrett portal Lambda functions',
      allowAllOutbound: true,
    })

    // Security group for Aurora cluster
    const dbSG = new ec2.SecurityGroup(this, 'AuroraSG', {
      vpc: this.vpc,
      description: 'Security group for Barrett Aurora PostgreSQL cluster',
    })
    dbSG.addIngressRule(this.lambdaSecurityGroup, ec2.Port.tcp(5432), 'Allow Lambda to connect to Aurora')

    // Aurora Serverless v2 PostgreSQL cluster
    this.dbCluster = new rds.DatabaseCluster(this, 'BarrettAurora', {
      engine: rds.DatabaseClusterEngine.auroraPostgres({
        version: rds.AuroraPostgresEngineVersion.VER_15_3,
      }),
      writer: rds.ClusterInstance.serverlessV2('writer'),
      serverlessV2MinCapacity: 0.5,
      serverlessV2MaxCapacity: 4,
      vpc: this.vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [dbSG],
      defaultDatabaseName: 'barrett_portal',
      enableDataApi: true,
      deletionProtection: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      backup: { retention: cdk.Duration.days(7) },
    })

    this.dbSecret = this.dbCluster.secret!

    // Outputs
    new cdk.CfnOutput(this, 'DbClusterArn', {
      value: this.dbCluster.clusterArn,
      exportName: 'BarrettDbClusterArn',
    })
    new cdk.CfnOutput(this, 'DbSecretArn', {
      value: this.dbSecret.secretArn,
      exportName: 'BarrettDbSecretArn',
    })
    new cdk.CfnOutput(this, 'VpcId', {
      value: this.vpc.vpcId,
      exportName: 'BarrettVpcId',
    })
  }
}
