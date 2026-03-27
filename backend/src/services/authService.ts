import { verifyMessage } from 'ethers';

export function buildSignInMessage(params: { address: string; nonce: string; chainId: number }) {
  const { address, nonce, chainId } = params;
  return [
    'Arc Auction Platform Sign-In',
    `Address: ${address}`,
    `ChainId: ${chainId}`,
    `Nonce: ${nonce}`,
    'By signing, you agree to authenticate with this application.'
  ].join('\n');
}

export function verifyAddressSignature(params: { address: string; message: string; signature: string }) {
  const recovered = verifyMessage(params.message, params.signature);
  return recovered.toLowerCase() === params.address.toLowerCase();
}
