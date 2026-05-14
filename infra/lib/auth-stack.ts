import * as cdk from 'aws-cdk-lib'
import * as cognito from 'aws-cdk-lib/aws-cognito'
import { Construct } from 'constructs'

export class AuthStack extends cdk.Stack {
  public readonly userPool: cognito.UserPool
  public readonly userPoolClient: cognito.UserPoolClient

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props)

    this.userPool = new cognito.UserPool(this, 'BarrettUserPool', {
      userPoolName: 'barrett-portal-users',
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        fullname: { required: false, mutable: true },
      },
      passwordPolicy: {
        minLength: 12,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
        tempPasswordValidity: cdk.Duration.days(7),
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: { sms: false, otp: true },
    })

    // User groups
    const groups: { groupName: string; description: string; precedence: number }[] = [
      { groupName: 'admin',   description: 'Full access to all portal features',        precedence: 1 },
      { groupName: 'manager', description: 'Read/write access to department data',       precedence: 2 },
      { groupName: 'viewer',  description: 'Read-only access to dashboards and reports', precedence: 3 },
    ]
    groups.forEach(g => new cognito.CfnUserPoolGroup(this, `Group-${g.groupName}`, {
      userPoolId: this.userPool.userPoolId,
      groupName: g.groupName,
      description: g.description,
      precedence: g.precedence,
    }))

    this.userPoolClient = this.userPool.addClient('BarrettPortalClient', {
      userPoolClientName: 'barrett-portal-web',
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.EMAIL, cognito.OAuthScope.OPENID, cognito.OAuthScope.PROFILE],
        callbackUrls: ['http://localhost:5173/callback', 'https://portal.barrettfinancial.com/callback'],
        logoutUrls: ['http://localhost:5173', 'https://portal.barrettfinancial.com'],
      },
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
      preventUserExistenceErrors: true,
    })

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: this.userPool.userPoolId,
      exportName: 'BarrettUserPoolId',
    })
    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: this.userPoolClient.userPoolClientId,
      exportName: 'BarrettUserPoolClientId',
    })
  }
}
