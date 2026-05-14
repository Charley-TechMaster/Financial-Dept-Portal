import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
  AdminListGroupsForUserCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { ok, badRequest, serverError, optionsResponse } from '../utils/response'

const cognitoClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION ?? 'us-east-1' })
const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID!

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  try {
    const userId = event.pathParameters?.id
    if (!userId) return badRequest('Missing user id')

    // PUT /users/{id}/permissions
    if (event.httpMethod === 'PUT') {
      const body = JSON.parse(event.body ?? '{}') as { groups: string[] }
      if (!Array.isArray(body.groups)) return badRequest('Body must contain a groups array')

      const validGroups = ['admin', 'manager', 'viewer']
      const invalid = body.groups.filter(g => !validGroups.includes(g))
      if (invalid.length) return badRequest(`Invalid groups: ${invalid.join(', ')}. Valid: ${validGroups.join(', ')}`)

      const currentResult = await cognitoClient.send(new AdminListGroupsForUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: userId,
      }))
      const currentGroups = (currentResult.Groups ?? []).map(g => g.GroupName!)

      // Remove from groups not in new list
      const toRemove = currentGroups.filter(g => !body.groups.includes(g))
      await Promise.all(toRemove.map(g =>
        cognitoClient.send(new AdminRemoveUserFromGroupCommand({
          UserPoolId: USER_POOL_ID,
          Username: userId,
          GroupName: g,
        }))
      ))

      // Add to new groups
      const toAdd = body.groups.filter((g: string) => !currentGroups.includes(g))
      await Promise.all(toAdd.map((g: string) =>
        cognitoClient.send(new AdminAddUserToGroupCommand({
          UserPoolId: USER_POOL_ID,
          Username: userId,
          GroupName: g,
        }))
      ))

      return ok({ userId, groups: body.groups, message: 'Permissions updated successfully' })
    }

    return badRequest('Method not supported')
  } catch (err) {
    return serverError(err)
  }
}
