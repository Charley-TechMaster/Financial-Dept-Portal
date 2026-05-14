import * as cdk from 'aws-cdk-lib'
import * as apigateway from 'aws-cdk-lib/aws-apigateway'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import * as lambdaNodejs from 'aws-cdk-lib/aws-lambda-nodejs'
import * as logs from 'aws-cdk-lib/aws-logs'
import * as wafv2 from 'aws-cdk-lib/aws-wafv2'
import * as cognito from 'aws-cdk-lib/aws-cognito'
import * as iam from 'aws-cdk-lib/aws-iam'
import * as s3 from 'aws-cdk-lib/aws-s3'
import * as rds from 'aws-cdk-lib/aws-rds'
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager'
import * as ec2 from 'aws-cdk-lib/aws-ec2'
import { Construct } from 'constructs'
import * as path from 'path'

interface ApiStackProps extends cdk.StackProps {
  bucket: s3.Bucket
  dbCluster: rds.DatabaseCluster
  dbSecret: secretsmanager.ISecret
  userPool: cognito.UserPool
  vpc: ec2.Vpc
  lambdaSecurityGroup: ec2.SecurityGroup
}

export class ApiStack extends cdk.Stack {
  public readonly apiUrl: string

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props)

    const { bucket, dbCluster, dbSecret, userPool, vpc, lambdaSecurityGroup } = props

    // Shared Lambda environment
    const lambdaEnv = {
      AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      DB_CLUSTER_ARN: dbCluster.clusterArn,
      DB_SECRET_ARN: dbSecret.secretArn,
      S3_BUCKET_NAME: bucket.bucketName,
      COGNITO_USER_POOL_ID: userPool.userPoolId,
    }

    // Shared Lambda options
    const commonLambdaProps: Partial<lambdaNodejs.NodejsFunctionProps> = {
      runtime: lambda.Runtime.NODEJS_20_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      environment: lambdaEnv,
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [lambdaSecurityGroup],
      bundling: { minify: true, sourceMap: false, target: 'es2020' },
      logRetention: logs.RetentionDays.ONE_MONTH,
    }

    // Lambda functions
    const departmentsFn = new lambdaNodejs.NodejsFunction(this, 'DepartmentsFn', {
      ...commonLambdaProps,
      functionName: 'barrett-portal-departments',
      entry: path.join(__dirname, '../../backend/src/handlers/departments.ts'),
      description: 'Handles GET /departments and GET /departments/{id}/metrics',
    })

    const reportsFn = new lambdaNodejs.NodejsFunction(this, 'ReportsFn', {
      ...commonLambdaProps,
      functionName: 'barrett-portal-reports',
      entry: path.join(__dirname, '../../backend/src/handlers/reports.ts'),
      description: 'Handles POST /departments/{id}/reports',
    })

    const filesFn = new lambdaNodejs.NodejsFunction(this, 'FilesFn', {
      ...commonLambdaProps,
      functionName: 'barrett-portal-files',
      entry: path.join(__dirname, '../../backend/src/handlers/files.ts'),
      description: 'Handles all /files/* endpoints',
      timeout: cdk.Duration.seconds(60),
      memorySize: 1024,
    })

    const auditFn = new lambdaNodejs.NodejsFunction(this, 'AuditFn', {
      ...commonLambdaProps,
      functionName: 'barrett-portal-audit',
      entry: path.join(__dirname, '../../backend/src/handlers/audit.ts'),
      description: 'Handles GET /audit/logs',
    })

    const usersFn = new lambdaNodejs.NodejsFunction(this, 'UsersFn', {
      ...commonLambdaProps,
      functionName: 'barrett-portal-users',
      entry: path.join(__dirname, '../../backend/src/handlers/users.ts'),
      description: 'Handles PUT /users/{id}/permissions',
    })

    // Grant permissions
    dbSecret.grantRead(departmentsFn)
    dbSecret.grantRead(reportsFn)
    dbSecret.grantRead(filesFn)
    dbCluster.grantDataApiAccess(departmentsFn)
    dbCluster.grantDataApiAccess(reportsFn)
    dbCluster.grantDataApiAccess(filesFn)

    bucket.grantReadWrite(filesFn)
    bucket.grantReadWrite(reportsFn)

    usersFn.addToRolePolicy(new iam.PolicyStatement({
      actions: [
        'cognito-idp:AdminAddUserToGroup',
        'cognito-idp:AdminRemoveUserFromGroup',
        'cognito-idp:AdminListGroupsForUser',
      ],
      resources: [userPool.userPoolArn],
    }))

    auditFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ['logs:FilterLogEvents', 'logs:DescribeLogGroups', 'logs:DescribeLogStreams'],
      resources: ['*'],
    }))

    filesFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ['textract:StartDocumentTextDetection', 'textract:GetDocumentTextDetection'],
      resources: ['*'],
    }))

    // API Gateway
    const logGroup = new logs.LogGroup(this, 'ApiGatewayLogs', {
      logGroupName: '/barrett-portal/apigw-access',
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    })

    const api = new apigateway.RestApi(this, 'BarrettApi', {
      restApiName: 'barrett-portal-api',
      description: 'Barrett Financial Group Analytics Portal API',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Amz-Date', 'X-Api-Key', 'X-Amz-Security-Token'],
      },
      deployOptions: {
        stageName: 'prod',
        accessLogDestination: new apigateway.LogGroupLogDestination(logGroup),
        accessLogFormat: apigateway.AccessLogFormat.jsonWithStandardFields(),
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: false,
        metricsEnabled: true,
        throttlingBurstLimit: 100,
        throttlingRateLimit: 50,
      },
    })

    // Cognito authorizer
    const authorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'PortalAuthorizer', {
      cognitoUserPools: [userPool],
      authorizerName: 'BarrettCognitoAuthorizer',
    })
    const authOptions: apigateway.MethodOptions = {
      authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    }

    // Routes
    const deptResource = api.root.addResource('departments')
    deptResource.addMethod('GET', new apigateway.LambdaIntegration(departmentsFn), authOptions)

    const deptId = deptResource.addResource('{id}')
    deptId.addResource('metrics').addMethod('GET', new apigateway.LambdaIntegration(departmentsFn), authOptions)
    deptId.addResource('reports').addMethod('POST', new apigateway.LambdaIntegration(reportsFn), authOptions)

    const filesResource = api.root.addResource('files')
    filesResource.addResource('presigned-url').addMethod('GET', new apigateway.LambdaIntegration(filesFn), authOptions)

    const importResource = filesResource.addResource('import')
    importResource.addResource('xlsx').addMethod('POST', new apigateway.LambdaIntegration(filesFn), authOptions)
    importResource.addResource('csv').addMethod('POST', new apigateway.LambdaIntegration(filesFn), authOptions)
    importResource.addResource('pdf').addMethod('POST', new apigateway.LambdaIntegration(filesFn), authOptions)

    filesResource.addResource('export').addResource('{format}').addMethod('GET', new apigateway.LambdaIntegration(filesFn), authOptions)
    filesResource.addResource('{fileId}').addMethod('DELETE', new apigateway.LambdaIntegration(filesFn), authOptions)

    const auditResource = api.root.addResource('audit')
    auditResource.addResource('logs').addMethod('GET', new apigateway.LambdaIntegration(auditFn), authOptions)

    const usersResource = api.root.addResource('users')
    usersResource.addResource('{id}').addResource('permissions').addMethod('PUT', new apigateway.LambdaIntegration(usersFn), authOptions)

    // WAF WebACL
    const webAcl = new wafv2.CfnWebACL(this, 'BarrettWaf', {
      name: 'barrett-portal-waf',
      scope: 'REGIONAL',
      defaultAction: { allow: {} },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: 'barrett-portal-waf',
        sampledRequestsEnabled: true,
      },
      rules: [
        {
          name: 'AWSManagedRulesCommonRuleSet',
          priority: 1,
          overrideAction: { none: {} },
          statement: {
            managedRuleGroupStatement: {
              vendorName: 'AWS',
              name: 'AWSManagedRulesCommonRuleSet',
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'AWSManagedRulesCommonRuleSet',
            sampledRequestsEnabled: true,
          },
        },
        {
          name: 'AWSManagedRulesKnownBadInputsRuleSet',
          priority: 2,
          overrideAction: { none: {} },
          statement: {
            managedRuleGroupStatement: {
              vendorName: 'AWS',
              name: 'AWSManagedRulesKnownBadInputsRuleSet',
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'AWSManagedRulesKnownBadInputsRuleSet',
            sampledRequestsEnabled: true,
          },
        },
        {
          name: 'RateLimitRule',
          priority: 3,
          action: { block: {} },
          statement: {
            rateBasedStatement: {
              limit: 1000,
              aggregateKeyType: 'IP',
            },
          },
          visibilityConfig: {
            cloudWatchMetricsEnabled: true,
            metricName: 'RateLimitRule',
            sampledRequestsEnabled: true,
          },
        },
      ],
    })

    // Associate WAF with API Gateway stage
    new wafv2.CfnWebACLAssociation(this, 'WafAssociation', {
      resourceArn: `arn:aws:apigateway:${this.region}::/restapis/${api.restApiId}/stages/prod`,
      webAclArn: webAcl.attrArn,
    })

    this.apiUrl = api.url

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      exportName: 'BarrettApiUrl',
    })
    new cdk.CfnOutput(this, 'ApiId', {
      value: api.restApiId,
      exportName: 'BarrettApiId',
    })
  }
}
