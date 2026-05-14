#!/usr/bin/env node
import 'source-map-support/register'
import * as cdk from 'aws-cdk-lib'
import { DatabaseStack } from '../lib/database-stack'
import { StorageStack } from '../lib/storage-stack'
import { AuthStack } from '../lib/auth-stack'
import { ApiStack } from '../lib/api-stack'

const app = new cdk.App()

const env: cdk.Environment = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region:  process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
}

const tags: Record<string, string> = {
  Project:     'BarrettFinancialPortal',
  Environment: process.env.ENVIRONMENT ?? 'prod',
  ManagedBy:   'CDK',
  Owner:       'charley@barrettfinancial.com',
}

const dbStack = new DatabaseStack(app, 'BarrettDatabaseStack', { env, tags })
const storageStack = new StorageStack(app, 'BarrettStorageStack', { env, tags })
const authStack = new AuthStack(app, 'BarrettAuthStack', { env, tags })

const apiStack = new ApiStack(app, 'BarrettApiStack', {
  env,
  tags,
  bucket:              storageStack.filesBucket,
  dbCluster:           dbStack.dbCluster,
  dbSecret:            dbStack.dbSecret,
  userPool:            authStack.userPool,
  vpc:                 dbStack.vpc,
  lambdaSecurityGroup: dbStack.lambdaSecurityGroup,
})

// Explicit dependency ordering
apiStack.addDependency(dbStack)
apiStack.addDependency(storageStack)
apiStack.addDependency(authStack)

app.synth()
